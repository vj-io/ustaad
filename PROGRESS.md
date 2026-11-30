# PROGRESS — Ustaad (hackathon build, 2026-11-30)

## Live
- **https://ustaad-fo42.onrender.com** (Render free web service `srv-dc6p0kuc6qcc73cu7al0`, Singapore; Render Postgres `dpg-dc6otkh5efls73ad76vg-a`; repo github.com/vj-io/ustaad `main`). Free instances sleep after 15 min idle: the first request after that can take ~50 s.

## Done
- Next.js 16.4 (App Router, TS strict), Tailwind 4, ESLint, Vitest, Playwright; Hindi-default i18n (`messages/*.json`, cookie toggle).
- Judge Mode guided tour at `/demo` (built by a parallel worker on branch `demo-tour` c07cfb0, merged here with `--no-ff`), linked from the nav and as the primary landing CTA.
- P1: live webcam judge path (getUserMedia + MediaRecorder + hi-IN SpeechRecognition, 30 s cap, recording-relative timestamps); capture of a new task from live narration (each final segment -> draft step, "Narration draft — edit before approving"); doodle/sketchnote UI redesign (notebook tabs, stamps, sticky notes, ID-card credential with QR, hero sketch, 2036 capsule note); 360 px layout checked.
- `lib/schemas.ts`, `lib/scorer.ts` (ARCHITECTURE §6), `lib/vc.ts` (jose EdDSA JWT-VC), `lib/narration.ts` (narration check), `lib/store.ts` (append-only FS/Blob store), `lib/models.ts` (gateway: timeout, 1 retry, ₹ log, daily cap, Gemini request builder), `lib/tutor.ts` (BM25 retrieval).
- Judge flow: `/judge` fallback clip -> FAIL (s2 skipped, spoken feedback) -> retry correct clip -> PASS -> confirm as demo supervisor -> credential + QR -> `/verify/<id>` Valid.
- Pages: landing, capture, SOP list/editor, tutor, assess (+ results timeline), review, credential, verify (+ `?format=json`), cluster, eval, judge. `/.well-known/did.json`, `/api/health`.

## Verified
- At eb70929 (live): `pnpm lint` clean; `pnpm test` 53 passed + 1 skipped; `pnpm build` clean; `pnpm test:e2e` 3/3 locally AND against the live URL (`E2E_BASE_URL=https://ustaad-fo42.onrender.com`): judge loop, live speech path, `/demo` 6 chapters -> FAIL -> PASS -> credential QR -> VALID -> TAMPERED. All nav routes 200 live.
- Lighthouse (landing, local prod build, mobile preset, Playwright's cached Chromium on this Mac): performance 86 (target 90 not met; LCP 4.1 s is the Kalam Devanagari web font), accessibility 100, best practices 96, SEO 100.
- Earlier: `pnpm lint` clean; `pnpm test` 49 passed + 1 skipped (pg live test needs TEST_DATABASE_URL; the Render DB has an empty IP allow list so it is unreachable from outside Render); `pnpm build` clean, no warnings.
- `pnpm test:e2e` 2/2 (run with `PW_CHROMIUM_PATH=<cached chromium-headless-shell-1248>` because Playwright 1.65's pinned Chromium is not downloaded): judge fallback -> FAIL with s2 skipped and spoken "चरण 2 छूट गया — ज़ीरो एरर नहीं जाँचा" -> retry -> PASS -> confirm -> credential -> /verify Valid -> forged token Tampered, under 45 s; live path with stubbed SpeechRecognition -> PASS.
- Deployed (curl on https://ustaad-fo42.onrender.com, commit 2a5d43b+): skip clip -> fail 0.875, s2 skipped; correct clip -> pass; trainee review -> 403; issue before confirm -> 409; supervisor confirm -> 200; credential issued; `/verify/<id>?format=json` -> valid with iss did:web:ustaad-fo42.onrender.com; `/verify/<id>?t=<jwt>` page Valid; payload-tampered token -> tampered; `/.well-known/did.json` 200; every nav route 200.
- 0 console errors and 0 px horizontal overflow at 360 px on 12 routes (Playwright script, local prod build).
- Eval (`pnpm eval`, 5 synthetic clips, 36 steps): script transcripts 100% agreement / 100% critical-skip recall / 0% can't-tell; whisper-small STT transcripts 50.0% / 50.0% / 19.4% with 18 known failures (listed on /eval). Targets (85/100/15) are NOT met on real STT of the TTS narration.

## Decisions
- Hosting: Vercel personal team is blocked (402 fair-use); the human chose a Render free web service + free Render Postgres. Start command (set by orchestrator) runs `./node_modules/.bin/next start -p ${PORT:-10000}` because Corepack paused on downloading pnpm at start-up.
- Storage: no Supabase; `lib/store.ts` append-only object store: FS `.data/` locally, Postgres (one `records(key, value jsonb, created_at)` table, `INSERT ... ON CONFLICT DO NOTHING`, 0 rows = StoreConflict) when `DATABASE_URL` is set. The Vercel Blob backend was dropped. First deploy wrote JSON strings into jsonb (postgres.js serialised a string bound to `::jsonb` again); fixed with `sql.json(obj)` and reads decode legacy string rows.
- Verification is stateless when needed: the "open verify page" link carries the JWT (`/verify/<id>?t=<jwt>`); the QR encodes the short `/verify/<id>` (record persisted in Postgres) so it scans off a projector.
- did:web issuer on Render = `did:web:$RENDER_EXTERNAL_HOSTNAME` (Render CLI 2.24 cannot update env vars; the stale `VC_ISSUER_DID` env on the service is ignored there). Production VC key generated separately from the dev key, passed base64-encoded (`keysFromEnv` accepts JSON or base64). Every key written once; approved SOP versions immutable because the store refuses overwrite (test: tests/unit/store.test.ts). Every SOP edit saves a new version; approval is a separate `approvals/<id>-v<n>` record.
- Auth: no login wall. Header role switcher (cookie), "Demo workspace — synthetic org" banner. Supervisor-only API actions check the role cookie server-side. No RLS (no Postgres). This is a demo control, not security.
- AI mode: no Gemini/Sarvam keys. Assessments use the narration check ("Narration check (no video model)" badge). Capture on seeded masters returns pre-computed StepGraphs ("Pre-computed (mock)"). Tutor speech uses browser Web Speech ("Browser speech").
- Gemini path implemented against the Interactions API (`/v1beta/interactions`, video part with `processing: "agentic"`, `response_format` JSON schema, `Api-Revision: 2026-05-20`) and Files API resumable upload; not live-tested (no key); fetch-stub unit test only. Not yet wired into the assessment route (would need video upload); `/api/health` reports `ai_mode`.
- Narration matcher: each segment is assigned to the step(s) with the best score = distinct keyword hits + 3 x share of segment words found in that step's quote/title (a runner-up within 75% also counts, for merged speech); a step needs at least one keyword hit. Out of order = a later SOP step was heard before it. Same rule derives eval labels from `order`.
- Judge fallback + retry clips (and `/assess` seeded clips) grade from `seed/scripts/<clip>.json` (narration script with real audio timings, step_id stripped before matching), shown with the note "Transcript: narration script of the synthetic clip (no live speech recognition)". Reason: whisper-small mangles the TTS Hindi so the correct clip FAILs (orchestrator contract update).
- Tutor retrieval uses a lighter normalisation (keeps matras) than the narration check (drops matras) because matra-stripped words collide (ज़ीरो/ज़ोर, कैसे/कस).
- `cacheComponents`/`partialPrefetching` removed from the scaffold's next.config (cookie-driven role/lang pages are dynamic).
- `/verify/:id?format=json` and `/.well-known/did.json` are rewrites to route handlers (`next.config.ts`).
- `AGENTS.md`/`CLAUDE.md` written by `next dev`/create-next-app are gitignored rather than committed.
- i18n: two files per language (`hi.json` + `hi.more.json`) because two builders wrote strings in parallel; merged at load.
- Cost badge shows ₹0.00 for the narration check (runs locally, no paid model call).
- Eval reports two runs side by side: narration scripts (tests the matcher; labels stripped) and whisper-small STT (real STT). No whisper misspellings were added to keywords.
- In narration mode an "observed" step is labelled "सुना / Heard" (the check heard it, it did not see it); evidence text is localised.
- `seed/scripts` and `seed/transcripts` are imported at build time / read by `pnpm eval`, so they are committed with the code.

## Verified APIs
- Gemini (docs at ai.google.dev, now redirecting to aistudio.google.com/docs, read 2026-11-30): models list includes `gemini-3.8-flash`, `gemini-3.5-flash-lite`; Files API resumable upload at `upload/v1beta/files` (X-Goog-Upload-* headers, poll `v1beta/{file.name}` until ACTIVE); video understanding via `POST v1beta/interactions` with `input:[{type:"video",uri,mime_type,processing:"agentic"},{type:"text"}]`, JSON via `response_format:{type:"text",mime_type:"application/json",schema}` and header `Api-Revision: 2026-05-20`; auth `x-goog-api-key`.
- Sarvam (docs.sarvam.ai): STT `POST https://api.sarvam.ai/speech-to-text` multipart, model `saaras:v4`, `language_code` hi-IN, mode codemix; TTS `POST https://api.sarvam.ai/text-to-speech`, model `bulbul:v4-flash`, `speaker` e.g. `ishita_hi_ads`, response `audios[0]` base64 WAV; header `api-subscription-key`. Not implemented (no key); browser speech used instead.

## Needs from human
- Optional: delete the stale `VC_ISSUER_DID=did:web:ustaad.onrender.com` env var on the Render service (ignored on Render, harmless).
- The Vercel personal team is blocked for fair use; unblock it if Vercel hosting is wanted later.
- GEMINI_API_KEY / SARVAM_API_KEY to enable the real video model and Sarvam speech.
- Real master/trainee footage and human labels for a real golden set (current clips are synthetic TTS illustrations).
