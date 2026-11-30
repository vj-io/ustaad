# PROGRESS — Ustaad (hackathon build, 2026-11-30)

## Done
- Next.js 16.4 (App Router, TS strict), Tailwind 4, ESLint, Vitest, Playwright; Hindi-default i18n (`messages/*.json`, cookie toggle).
- `lib/schemas.ts`, `lib/scorer.ts` (ARCHITECTURE §6), `lib/vc.ts` (jose EdDSA JWT-VC), `lib/narration.ts` (narration check), `lib/store.ts` (append-only FS/Blob store), `lib/models.ts` (gateway: timeout, 1 retry, ₹ log, daily cap, Gemini request builder), `lib/tutor.ts` (BM25 retrieval).
- Judge flow: `/judge` fallback clip -> FAIL (s2 skipped, spoken feedback) -> retry correct clip -> PASS -> confirm as demo supervisor -> credential + QR -> `/verify/<id>` Valid.
- Pages: landing, capture, SOP list/editor, tutor, assess (+ results timeline), review, credential, verify (+ `?format=json`), cluster, eval, judge. `/.well-known/did.json`, `/api/health`.

## Verified
- (see Report section at bottom, updated as checks run)

## Decisions
- Storage: no Supabase; `lib/store.ts` append-only object store (FS `.data/` locally, Vercel Blob private when `BLOB_READ_WRITE_TOKEN` is set). Every key written once; approved SOP versions immutable because the store refuses overwrite (test: tests/unit/store.test.ts). Every SOP edit saves a new version; approval is a separate `approvals/<id>-v<n>` record.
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

## Verified APIs
- Gemini (docs at ai.google.dev, now redirecting to aistudio.google.com/docs, read 2026-11-30): models list includes `gemini-3.8-flash`, `gemini-3.5-flash-lite`; Files API resumable upload at `upload/v1beta/files` (X-Goog-Upload-* headers, poll `v1beta/{file.name}` until ACTIVE); video understanding via `POST v1beta/interactions` with `input:[{type:"video",uri,mime_type,processing:"agentic"},{type:"text"}]`, JSON via `response_format:{type:"text",mime_type:"application/json",schema}` and header `Api-Revision: 2026-05-20`; auth `x-goog-api-key`.
- Sarvam (docs.sarvam.ai): STT `POST https://api.sarvam.ai/speech-to-text` multipart, model `saaras:v4`, `language_code` hi-IN, mode codemix; TTS `POST https://api.sarvam.ai/text-to-speech`, model `bulbul:v4-flash`, `speaker` e.g. `ishita_hi_ads`, response `audios[0]` base64 WAV; header `api-subscription-key`. Not implemented (no key); browser speech used instead.

## Needs from human
- GEMINI_API_KEY / SARVAM_API_KEY to enable the real video model and Sarvam speech.
- Real master/trainee footage and human labels for a real golden set (current clips are synthetic TTS illustrations).
