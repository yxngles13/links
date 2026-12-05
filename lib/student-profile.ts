// lib/student-profile.ts
// Reads for student_public_profiles. The public profile UI is gone; the row
// still holds the name, old prompt answers and reminder_seen_at.
import type { SupabaseClient } from '@supabase/supabase-js'
import { isMissingTable } from '@/components/MigrationNotice'
import type { PromptAnswer } from '@/lib/profile'

export type PublicProfile = {
  user_id: string
  full_name: string | null
  headline: string | null
  prompts: PromptAnswer[]
  linkedin_url: string | null
  github_url: string | null
  photo_path: string | null
  resume_path: string | null
  reminder_seen_at: string | null
}

// `missing` = the migration hasn't been run yet, so pages can say so instead
// of crashing.
export async function getPublicProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<{ profile: PublicProfile | null; missing: boolean }> {
  const { data, error } = await supabase.from('student_public_profiles').select('*').eq('user_id', userId).maybeSingle()
  if (error) {
    if (isMissingTable(error)) return { profile: null, missing: true }
    throw new Error(`Could not load profile: ${error.message}`)
  }
  return { profile: data ? { ...data, prompts: cleanPrompts(data.prompts) } : null, missing: false }
}

// Rows can be written straight through the API, not only by our form, so
// never trust the shape of the stored JSON when rendering it.
function cleanPrompts(value: unknown): PromptAnswer[] {
  if (!Array.isArray(value)) return []
  return value.filter((p): p is PromptAnswer => typeof p?.key === 'string' && typeof p?.answer === 'string')
}
