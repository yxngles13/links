# Links

Links helps Cal Poly Pomona students find the people who can open doors for them.

- **Research matching.** Students fill out a short profile (major, coursework, skills, interests, goals). Links ranks CPP computer science professors by how closely their research overlaps, with a plain-language explanation for each match, questions to ask, and a draft outreach message.
- **Network tracker.** Log the people you meet and every conversation you have with them. Links suggests questions for next time, drafts follow-ups, and reminds you when it's time to reach out again.
- **Chrome extension.** The "+ Add to network" popup saves someone to your network from any page. On a LinkedIn profile it fills in their name, role, company, and URL for you.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) with React 19 and Tailwind CSS 4
- [Supabase](https://supabase.com) for auth and Postgres (pgvector for matching)
- [Groq](https://groq.com) (`openai/gpt-oss-120b`) for match explanations, follow-up drafts, and LinkedIn parsing
- [`@xenova/transformers`](https://github.com/xenova/transformers.js) (`all-MiniLM-L6-v2`) for embeddings. It runs locally, so embeddings need no API key.
- Deployed on Vercel

## Getting started

### 1. Install

```bash
npm install
```

### 2. Configure environment

Create `.env.local` in the repo root:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...        # scripts only; never expose to the browser
GROQ_API_KEY=...

# Optional
NEXT_PUBLIC_CHROME_EXTENSION_URL=... # Chrome Web Store listing; shows the "Add to Chrome" buttons
AI_CREDITS=on                        # turn on the daily AI credit limit (off by default)
```

### 3. Set up the database

Apply the SQL files in `supabase/migrations/` to your Supabase project, in order. These files add to the base schema (`student_profiles`, `opportunities`, `match_recommendations`, `network_*`, and the `match_opportunities` function). They don't create it, so a fresh project needs those tables first.

The app keeps working when a migration hasn't been run yet. Features that depend on it show a notice or stay switched off.

### 4. Seed data

```bash
npx tsx scripts/seed-opportunities.ts   # professors + their embeddings
npx tsx scripts/seed-demo-user.ts       # demo account with ready-made matches
```

The demo account signs in as `demo@links-demo.com` / `links-demo-2026`. You can override these with `DEMO_EMAIL` and `DEMO_PASSWORD`. Both scripts are safe to re-run.

The first embedding run downloads the model (about 23 MB) and caches it.

### 5. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (`lib/**/*.test.ts`, Node's built-in test runner) |
| `npx tsx scripts/test-generate-matches.ts` | Run the matching pipeline end to end against a throwaway user |
| `node scripts/package-extension.mjs [app-url]` | Build the Chrome Web Store zip into `dist/` |

## Project layout

```
app/          Routes: landing, login, onboarding, matches, professors, network, follow-ups, profile
app/api/      Contacts API used by the Chrome extension
components/   Shared UI
lib/          Matching, embeddings, AI generation, credits, and their tests
utils/        Supabase clients (browser, server, proxy)
proxy.ts      Auth session refresh + route protection (must stay at the repo root)
extension/    Chrome extension source (developer build)
scripts/      Seeding, testing, and packaging scripts
supabase/     SQL migrations
```

## How matching works

1. `scripts/seed-opportunities.ts` embeds each professor's research areas and stores the vectors in `opportunities`.
2. When a student saves their profile, `lib/matching.ts` embeds their answers with the same model (`lib/embeddings.ts`) and calls `match_opportunities` to rank every professor by similarity.
3. For each match, `lib/generate-match-content.ts` asks Groq for an explanation, questions to ask, and an outreach draft. Results are cached in `match_recommendations`.

## Chrome extension

See [`extension/README.md`](extension/README.md) for loading it unpacked during development and for how it authenticates. In short, it reuses your normal Links session cookie, so it needs no separate login.

To publish an update, run `node scripts/package-extension.mjs`. The command builds a store version locked to the production URL and removes the localhost permission and the options page.
