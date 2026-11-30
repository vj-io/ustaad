# IMPLEMENTATION PLAN — Ustaad

Build the milestones in order. Each has acceptance criteria (AC). A milestone is done only when its AC pass and `pnpm lint && pnpm test && pnpm build` is green.

## Repo layout

```
app/
  (public)/page.tsx          landing
  judge/                     Judge Test mode
  capture/                   record / upload master video
  sop/[id]/                  SOP editor and viewer
  tutor/                     voice tutor
  assess/[id]/               trainee test and results timeline
  review/                    supervisor queue
  credential/[id]/           credential card + QR
  verify/[id]/               public verify page
  cluster/                   heatmap
  eval/                      golden-set results
  api/...                    route handlers (see ARCHITECTURE.md §9)
  .well-known/did.json/      did:web document
lib/
  agents/{capture,assessor,tutor}.ts
  models.ts                  single gateway for all AI calls
  scorer.ts                  deterministic pass/fail
  vc.ts                      credential issue / verify
  schemas.ts                 Zod schemas
  jobs.ts                    queue helpers
  fixtures/                  mock-mode outputs
messages/{hi,en}.json        i18n strings
supabase/migrations/
scripts/{seed.ts,vc-keygen.ts}
seed/videos/                 team-recorded clips (not in git if large)
eval/{golden/,run.ts,results/}
tests/{unit,e2e}/
PROGRESS.md
```

## Package scripts

`dev`, `build`, `lint`, `test` (Vitest), `test:e2e` (Playwright), `db:migrate`, `db:seed`, `eval`, `vc:keygen`.

## Environment variables

See `.env.example`. `AI_MODE=mock` must make the whole app work with no AI keys.

## Milestones

### M1 — Scaffold
- Next.js 15 + TypeScript strict + Tailwind + shadcn/ui + next-intl (hi default, en toggle).
- Supabase migrations for every table in ARCHITECTURE.md §8, with row-level security.
- Auth with roles; seeded demo users for each role, including `judge@ustaad.demo`.
- `lib/models.ts` with mock mode, cost logging and budget cap. `/api/health`.
- **AC:** login works for every role; RLS tests prove one org can't read another's rows; judge role can't write.

### M2 — Capture
- Record (MediaRecorder) or upload → Supabase Storage → job → Capture agent → Zod-valid StepGraph → draft SOP.
- Consent screen before first recording; consent row written.
- Steps appear in the UI as soon as the job finishes (poll `/api/jobs/:id`).
- **AC:** in mock mode the seeded caliper video yields 6–9 steps. With real keys, step timestamps are within ±2 seconds of hand labels.

### M3 — SOP editor, versioning, approval
- Edit titles, quotes, tools, acceptance; reorder; toggle safety-critical.
- Approve locks the version. Editing an approved SOP creates a new draft version.
- **AC:** a database trigger rejects UPDATE on approved content; a test proves it.

### M4 — Tutor
- Mic capture → speech-to-text → pgvector retrieval over approved steps → answer → text-to-speech.
- Answer shows the cited step and plays the master's clip from `t_start` to `t_end`.
- Injury/health questions get the supervisor message and are logged.
- **AC:** 10 seeded Hindi questions all cite the correct `step_id`; round trip of 4 seconds or less with real keys.

### M5 — Assessor and scorer
- Upload or record attempt → job → Assessor agent → `step_results` → scorer → result.
- Results timeline UI: one coloured bar per step, click to seek.
- Cost and latency badges; "AI suggestion" label.
- `pnpm eval` runs the golden set and writes `eval/results/latest.json`.
- **AC:** scorer has unit tests for every rule in ARCHITECTURE.md §6. With real keys and labelled clips: at least 85% per-step agreement and 100% safety-critical skip recall. If targets are missed, report the real numbers; do not tune the labels.

### M6 — Review and credentials
- Supervisor queue; per-step override with mandatory reason; confirm.
- Issue JWT-VC; QR code; credential card; public verify page; revoke.
- Audit event for every override, confirmation, issue and revoke.
- **AC:** a tampered JWT shows "Tampered"; a revoked one shows "Revoked"; a credential can't be issued without confirmation or for a non-pass result.

### M7 — Judge Test mode
- `/judge`: big-screen layout, preloaded caliper SOP, webcam capture with a 30-second cap, live progress, results timeline, spoken Hindi feedback, one-tap confirm as the demo supervisor, QR code.
- A "use fallback clip" button that runs a pre-recorded attempt if the camera or network fails.
- **AC:** 45 seconds or less end to end on a 4G connection with real keys; the whole flow works in mock mode.

### M8 — Cluster dashboard and eval page
- Heatmap of task × org pass rates from seeded data for 5 synthetic orgs. "Synthetic data" label.
- `/eval` shows the latest run: agreement, safety recall, can't-tell rate, confusion matrix, known failures.
- **AC:** heatmap renders from seed; `/eval` renders from `latest.json` and handles "no run yet".

### M9 — Polish
- Empty, loading and error states everywhere. "Couldn't grade, please retry" on model failure.
- Framing guide overlay on capture; cheap video-quality check before grading.
- Mobile layout checked at 360 px wide.
- **AC:** Lighthouse score of 90 or more on the landing page; no console errors across the full loop.

### M10 — Deploy and docs
- Vercel production deploy; Supabase production migrations; seed against production.
- README updated with: live URL, judge login, architecture image, real eval numbers, limits, synthetic-data note.
- **AC:** cold-start load under 10 seconds; `/api/health` OK; the final checklist in CLAUDE.md is fully ticked or each gap is listed in PROGRESS.md.

## Seed and demo data

**Tasks (3):**
1. Vernier caliper reading (includes a zero-error check)
2. Fire extinguisher PASS: Pull, Aim, Squeeze, Sweep
3. Bench grinder pre-start check (guard check is safety-critical)

**Videos the team records** (place in `seed/videos/`):

| File | What |
|---|---|
| `master_caliper.mp4`, `master_extinguisher.mp4`, `master_grinder.mp4` | Master doing the task while narrating in Hindi, 60–180 s |
| `trainee_<task>_correct_1.mp4`, `_correct_2.mp4` … | Correct attempts (4 total across tasks) |
| `trainee_<task>_skip_1.mp4` … | One step skipped (4 total; at least one skips a safety-critical step) |
| `trainee_<task>_order_1.mp4` … | Steps out of order (4 total) |

For the golden set, extend to 30 clips including a few in poor lighting, and label each in `eval/golden/labels.json`.

If videos are missing, the seed script must still succeed using fixtures and print which files are missing.

**Synthetic orgs (5):** units in Pithampur, Sanwer Road and Dewas, each flagged `is_synthetic = true`, with generated assessment histories for the heatmap.

## Testing plan

- **Vitest:** scorer rules, credential sign/verify/tamper/revoke, Zod schemas, budget cap.
- **Playwright:** full loop in mock mode (capture → approve → tutor → assess → review → credential → verify); Judge Test in mock mode.
- **Eval:** `pnpm eval` on the golden set with real keys.
- **CI:** always `AI_MODE=mock`. CI never spends money.

## Cutting scope

If time is short, ship M1–M7 and deploy. That is the full loop plus the Judge Test. Then M10's deploy and README, then M8–M9.
