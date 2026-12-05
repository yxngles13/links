// lib/profile.ts
//
// Pure helpers for the student profile: the personality prompt list (old
// answers still feed matching) and match cleanup. No `@/` imports so `npm test` can
// run this file directly under node.

// Answers are stored by key; generate-match-content uses the text as
// context for answers saved before the public profile was removed.
export const PROFILE_PROMPTS = [
  { key: 'problem', text: "A problem I can't stop thinking about…" },
  { key: 'rabbit_hole', text: 'The rabbit hole I went down most recently…' },
  { key: 'ask_me', text: "I'm the person you'd ask about…" },
  { key: 'summer_project', text: "A project I'd build if I had a free summer…" },
  { key: 'lab_vibe', text: 'My ideal lab vibe is…' },
  { key: 'working_on', text: "Something I'm bad at but working on…" },
  { key: 'learning', text: 'Currently learning…' },
  { key: 'best_class', text: "Best class I've taken and why…" },
  { key: 'outside_school', text: "Outside of school you'll find me…" },
  { key: 'lets_talk', text: "Let's talk about…" },
] as const

export type PromptAnswer = { key: string; answer: string }

export function promptText(key: string): string | null {
  return PROFILE_PROMPTS.find((p) => p.key === key)?.text ?? null
}

// After matching re-runs, rows for professors that fell out of the new top
// results are removed, unless the student saved them or picked them from
// Professors. Contacted ones are passed in as part of keepOpportunityIds.
export function staleMatchIds(
  rows: { id: string; opportunity_id: string; saved_at: string | null; picked_at?: string | null }[],
  keepOpportunityIds: Set<string>
): string[] {
  return rows.filter((r) => !r.saved_at && !r.picked_at && !keepOpportunityIds.has(r.opportunity_id)).map((r) => r.id)
}

// A column a migration adds (e.g. match_recommendations.picked_at) that
// hasn't been run yet: Postgres says 42703, PostgREST says it can't find it.
export function isMissingColumn(error: { code?: string; message?: string } | null | undefined) {
  return !!error && (error.code === '42703' || /column .* does not exist|could not find the .* column/i.test(error.message ?? ''))
}
