// app/profile/page.tsx
// Your own profile: the matching answers (the old onboarding form). Only you
// see this.
import AppNav from '@/components/AppNav'
import ProfileReminder from '@/components/ProfileReminder'
import SubmitButton from '@/components/SubmitButton'
import { requireUser } from '@/lib/auth'
import { OUT_OF_CREDITS } from '@/lib/credits'
import { saveMatchingAnswers } from './actions'

const HOURS = [
  { value: 2, label: '1–3' },
  { value: 5, label: '4–6' },
  { value: 8, label: '7+' },
]
const YEARS = ['Freshman', 'Sophomore', 'Junior', 'Senior']

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { error, saved } = await searchParams
  const { supabase, user } = await requireUser()

  const { data: answers } = await supabase
    .from('student_profiles')
    .select('major, academic_year, research_interests, technical_skills, coursework, career_goals, weekly_availability_hours')
    .eq('user_id', user.id)
    .maybeSingle()

  return (
    <>
      <AppNav active="profile" />
      <ProfileReminder />
      <main className="page" style={{ maxWidth: 960 }}>
        {error ? <div className="alert" role="alert">{error}</div> : null}
        <section id="matching" aria-labelledby="matching-title" className="card profile-section" style={{ scrollMarginTop: 24 }}>
          <div className="head-row">
            <h2 id="matching-title">
              What you want to <span className="accent">work on</span>
            </h2>
            <span className="meta">Only you see this. We use it to find professors whose work overlaps with yours.</span>
          </div>
          {saved === 'matching' ? (
            <p className="saved-note" role="status">Saved. Your matches are refreshing in the background.</p>
          ) : null}
          {saved === 'matching-nocredit' ? (
            <p className="saved-note" role="status">
              Saved. {OUT_OF_CREDITS} Save again then to refresh your matches.
            </p>
          ) : null}

          <form action={saveMatchingAnswers} className="form">
            <div className="form-row">
              <div className="field">
                <label htmlFor="major">Major</label>
                <input id="major" name="major" type="text" required defaultValue={answers?.major ?? ''} placeholder="Computer Science" className="input" />
              </div>
              <div className="field">
                <label htmlFor="academic_year">Academic year</label>
                <select id="academic_year" name="academic_year" required defaultValue={answers?.academic_year ?? 'Freshman'} className="input">
                  {YEARS.map((y) => <option key={y}>{y}</option>)}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="research_interests">Research interests</label>
              <input id="research_interests" name="research_interests" type="text" placeholder="Machine learning, computer vision" defaultValue={answers?.research_interests?.join(', ') ?? ''} className="input" />
              <p className="hint">Separate with commas.</p>
            </div>

            <div className="field">
              <label htmlFor="technical_skills">Technical skills</label>
              <input id="technical_skills" name="technical_skills" type="text" placeholder="Python, PyTorch, SQL" defaultValue={answers?.technical_skills?.join(', ') ?? ''} className="input" />
            </div>

            <div className="field">
              <label htmlFor="coursework">Relevant coursework</label>
              <input id="coursework" name="coursework" type="text" placeholder="CS 3110, CS 4200" defaultValue={answers?.coursework?.join(', ') ?? ''} className="input" />
            </div>

            <div className="field">
              <label htmlFor="career_goals">Career goals</label>
              <textarea id="career_goals" name="career_goals" rows={2} placeholder="What do you want out of research experience?" defaultValue={answers?.career_goals ?? ''} className="input" />
            </div>

            <fieldset className="field">
              <legend>Hours a week</legend>
              <div className="choices">
                {HOURS.map((h) => (
                  <label key={h.value} className="choice">
                    <input type="radio" name="weekly_availability_hours" value={h.value} defaultChecked={h.value === (answers?.weekly_availability_hours ?? 5)} />
                    <span style={{ minWidth: 56, justifyContent: 'center' }}>{h.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              {answers ? (
                <SubmitButton pendingText="Saving…">Save answers</SubmitButton>
              ) : (
                <SubmitButton pendingText="Finding your matches… about a minute">See my matches →</SubmitButton>
              )}
            </div>
          </form>
        </section>
      </main>
    </>
  )
}
