# Ustaad — उस्ताद

**Record once. Teach forever. Certify everyone.**
**एक बार रिकॉर्ड करें। हमेशा सिखाएँ। सबको प्रमाणित करें।**

Ustaad is a Hindi-first voice-and-video skill agent for India's factory floors. A master worker films one task while explaining it out loud. Ustaad turns that recording into a step-by-step SOP, a voice tutor and a skill test. When a supervisor confirms a pass, the worker receives a signed, verifiable skill credential they own.

BUILD 2036 (official hackathon of the 11th TiE Global Summit, Indore) · **Frontier 06: The Rise of New India** (MSME digitization + skilling)

| | |
|---|---|
| Live demo | **https://ustaad-fo42.onrender.com** (no login; free hosting sleeps after 15 min idle, first load can take ~50 s) |
| Judge Mode (guided 2-minute story on the live app) | https://ustaad-fo42.onrender.com/demo |
| Try it yourself in 45 s | https://ustaad-fo42.onrender.com/judge |
| Demo video (2:29) | https://github.com/vj-io/ustaad/releases/latest ([direct MP4](https://github.com/vj-io/ustaad/releases/download/v1.0-build2036/ustaad-demo.mp4)) |
| Deck (15 slides, official template) | [`docs/Ustaad_BUILD2036_Deck.pdf`](docs/Ustaad_BUILD2036_Deck.pdf) |
| Impact case | [`docs/IMPACT_CASE.md`](docs/IMPACT_CASE.md) |
| Evaluation | https://ustaad-fo42.onrender.com/eval · [`eval/results/latest.json`](eval/results/latest.json) |

## The problem

- Only **4.2%** of Indians aged 15–59 have formal vocational training (PLFS Annual Report 2025, MoSPI via PIB, 27 Mar 2026).
- Madhya Pradesh alone has **61,88,715 MSMEs** (MSME Dashboard); Pithampur employs **4–5 lakh** people (CM statement, 2026).
- In MSME factories, know-how lives in a few senior workers' heads and leaves when they retire. New hires learn by watching. Skills nobody wrote down can't be taught at scale, tested consistently, or proven to the next employer.

More sources: [`docs/IMPACT_CASE.md`](docs/IMPACT_CASE.md).

## The loop

1. **Capture.** A master records a task while narrating in Hindi. Ustaad drafts the steps with the master's own words and timestamps. A supervisor edits and approves; approved versions are immutable (edits create v+1).
2. **Teach.** A trainee asks by voice in Hindi ("ज़ीरो एरर कैसे देखें?"). The answer comes only from the approved SOP (≤ 60 words), cites the step and plays the master's clip of that step. Injury/health questions get "सुपरवाइज़र से तुरंत संपर्क करें" and an audit event.
3. **Test.** The trainee records an attempt. Every step gets a verdict with a timestamp: observed / skipped / out of order / can't tell. **Fixed code** (`lib/scorer.ts`) decides pass/fail, never the AI. Skipping a critical step is an automatic fail; "can't tell" on a critical step goes to review.
4. **Certify.** A supervisor confirms or overrides each step (reason required, audit-logged). Only then is a **W3C Verifiable Credential 2.0** issued as an EdDSA-signed JWT (did:web), shown as a QR code. Anyone can check it at `/verify/<id>`: **Valid**, **Revoked** or **Tampered**. It states: *Employer-attested skill evidence, not an NCVET certificate.*

The examiner is not a fixed checklist: it is the factory's own best worker. Every approved recording becomes the test.

## Judge Mode (2 minutes, no clicking needed)

`/demo` plays the whole loop as a guided story in 6 chapters, every one driven by the real APIs: the master's video with steps appearing as he says them → the approved v1 stamp → the tutor answering "ज़ीरो एरर कैसे देखें?" aloud with the master's clip → the Judge Test FAIL (step 2 skipped) → retry PASS → supervisor confirms → credential QR → verify VALID, then one character tampered → TAMPERED. Play/pause, previous/next, or skip straight to the Judge Test.

## Judge Test (45 seconds)

Open `/judge` → **play the fallback clip**: a synthetic trainee skips the zero-error check. Step 2's bar turns red, the result is **FAIL**, and Ustaad says "चरण 2 छूट गया — ज़ीरो एरर नहीं जाँचा". → **Retry with the correct clip** → **PASS** → **Confirm as demo supervisor** → credential with QR → verify page says **Valid**. Change a character in the middle of the token (the `t=` value in the "open verify page" link) and it says **Tampered**.

## Architecture

![Architecture](docs/architecture.png)

- **Web + API:** Next.js 16 (App Router, TypeScript strict), Tailwind 4, Zod on every input and every model output.
- **AI gateway:** `lib/models.ts` is the only path to any model: timeout, one retry, ₹ cost log, daily budget cap (`DAILY_AI_BUDGET_INR`).
- **Assessment today (no API key needed):** the *narration check* (`lib/narration.ts`) matches the spoken step cues of an attempt to the master's steps, with timestamps. Live attempts use the browser's Hindi speech recognition (Web Speech API, `hi-IN`); spoken feedback uses `speechSynthesis`.
- **Video model path:** Gemini video understanding (Files API upload + structured JSON output) is implemented in the gateway and unit-tested with a stubbed `fetch`, but **not live-tested and not yet wired into the assessment route** (no key during the hackathon). Sarvam STT/TTS endpoints are verified in docs, not implemented.
- **Credentials:** `jose`, EdDSA (Ed25519), JWT-VC 2.0, issuer `did:web` served at `/.well-known/did.json`. The QR encodes the short `/verify/<id>` link; the "open verify page" link and `?format=json&t=` also carry the signed token, so the check works even without the database.
- **Storage:** append-only object store (`lib/store.ts`): Postgres in production, filesystem locally. Every key is written once, so approvals, audit events and consents can't be edited.
- **Hosting:** Render web service + Render Postgres (free tiers).

## Evaluation (honest numbers)

`pnpm eval` runs the narration check on 5 synthetic trainee clips (36 steps; labels come from the clip definitions in `seed/sops.json`). Two transcript sources, side by side:

| Run | Per-step agreement | Critical-skip recall | "Can't tell" rate |
|---|---|---|---|
| Narration scripts (real audio timings; tests the matcher logic) | 100% | 100% | 0% |
| whisper-small speech-to-text of the same audio (real STT) | 50% | 50% | 19.4% |
| Targets (from GOAL.md) | ≥ 85% | 100% | ≤ 15% |

**What this means:** the step matcher is right when the words are heard, and off-the-shelf small speech-to-text on a synthetic voice is the weak link (it hears "जबरे" for "जबड़े", "में" for "मेन"). That is why the production path is Sarvam's Indian-language STT and a video model, with a human always confirming. These numbers say nothing about a video model, and the clips are synthetic text-to-speech illustrations, not real workers. Known failures are listed on `/eval`.

## What is real and what is synthetic

- **Real:** the full loop running live, the narration check, the deterministic scorer, the signed credentials and verify page, Hindi browser speech, append-only storage, the evaluation runs above.
- **Synthetic, and labelled wherever it appears:** every organisation, person, master and trainee clip (illustrated stand-ins with a macOS text-to-speech Hindi voice), and the cluster heatmap history. Seeded SOP step lists for the 3 master videos are pre-computed.

## Run it locally

```bash
pnpm install
pnpm vc:keygen          # prints a keypair; put it in .env.local as VC_PRIVATE_JWK
pnpm dev                # http://localhost:3000 (filesystem storage, no keys needed)
pnpm test               # unit tests (Vitest)
pnpm test:e2e           # Playwright: judge loop end to end
pnpm eval               # writes eval/results/latest.json
```

Optional env: `DATABASE_URL` (Postgres store), `AI_MODE=real` + `GEMINI_API_KEY`, `SARVAM_API_KEY`, `DAILY_AI_BUDGET_INR`. See `.env.example`.

## Responsible AI

- AI verdicts are labelled suggestions; nobody is certified without a human confirming.
- The model may say "can't tell"; that routes to review.
- Pass/fail is fixed, unit-tested code.
- Consent is recorded before any recording (DPDP Act 2023). No face recognition.
- The credential states it is not a government certificate.
- Evaluation is published with its method and its failures.

## Limits

- No login wall: a header role switcher (demo workspace). Supervisor-only actions check the role cookie server-side; this is a demo control, not real authentication.
- No row-level security (append-only object store instead of per-org Postgres tables).
- Not connected to Skill India Digital, DigiLocker or NCVET.
- Free hosting sleeps when idle; the free database expires on 2026-12-30.

Build log, decisions and verified API notes: [`PROGRESS.md`](PROGRESS.md). Product docs: [`docs/`](docs/).
