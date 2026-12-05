// app/profile/actions.ts
// Student profile writes: the matching answers (what /onboarding used to
// save) and dismissing the reminder.
'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { requireUser } from '@/lib/auth'
import { spendCredit } from '@/lib/credits'
import { toArray } from '@/lib/format'
import { generateMatchesForStudent } from '@/lib/matching'

const fail = (message: string): never => redirect(`/profile?error=${encodeURIComponent(message)}`)
const text = (formData: FormData, name: string) => String(formData.get(name) ?? '').trim()

export async function saveMatchingAnswers(formData: FormData) {
  const { supabase, user } = await requireUser()

  const { data: before } = await supabase.from('student_profiles').select('id').eq('user_id', user.id).maybeSingle()
  const weeklyHours = parseInt(text(formData, 'weekly_availability_hours'), 10)

  const { data: profile, error } = await supabase
    .from('student_profiles')
    .upsert(
      {
        user_id: user.id,
        major: text(formData, 'major'),
        academic_year: text(formData, 'academic_year'),
        research_interests: toArray(formData.get('research_interests')),
        technical_skills: toArray(formData.get('technical_skills')),
        coursework: toArray(formData.get('coursework')),
        career_goals: text(formData, 'career_goals'),
        weekly_availability_hours: Number.isFinite(weeklyHours) ? weeklyHours : null,
      },
      { onConflict: 'user_id' }
    )
    .select('id')
    .single()
  if (error || !profile) fail(`Could not save your answers: ${error?.message}`)

  revalidatePath('/', 'layout')

  // First time: free, and waits so the student lands on matches that
  // already exist (same as the old onboarding). After that, a refresh costs
  // an AI credit and runs in the background; with none left the answers
  // still save and matches refresh on a later save.
  if (!before) {
    await generateMatchesForStudent(profile!.id, supabase)
    redirect('/matches')
  }
  if (!(await spendCredit(supabase))) redirect('/profile?saved=matching-nocredit#matching')
  after(() =>
    generateMatchesForStudent(profile!.id, supabase).catch((err) => console.error('Background match refresh failed:', err))
  )
  redirect('/profile?saved=matching#matching')
}

// Both pop-up buttons land here; "Answer questions" also jumps to the form.
export async function dismissReminder(formData: FormData) {
  const { supabase, user } = await requireUser()
  const { error } = await supabase
    .from('student_public_profiles')
    .upsert({ user_id: user.id, reminder_seen_at: new Date().toISOString() }, { onConflict: 'user_id' })
  // Without this the pop-up would silently come back on every page.
  if (error) fail(`Could not save that: ${error.message}`)
  revalidatePath('/', 'layout')
  if (formData.get('go') === 'answer') redirect('/profile#matching')
}
