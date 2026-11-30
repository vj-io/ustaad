# ARCHITECTURE — Ustaad

## 1. System diagram

```mermaid
flowchart LR
  U["PWA: Next.js 15 on Vercel"] -->|upload| S[("Supabase Storage")]
  U --> API["Next.js Route Handlers / Server Actions"]
  API --> DB[("Supabase Postgres + pgvector")]
  API --> Q["Job queue: Postgres SKIP LOCKED"]
  Q --> CA["Capture Agent"]
  Q --> AA["Assessor Agent"]
  CA --> G["Gemini API: video understanding"]
  AA --> G
  API --> TA["Tutor Agent"]
  TA --> SV["Sarvam: speech-to-text and text-to-speech"]
  TA --> G
  AA --> SC["Deterministic Scorer"]
  SC --> HR["Human Review"]
  HR --> CI["Credential Issuer: jose EdDSA JWT-VC"]
  CI --> V["Public verify page"]
  API --> AN["Analytics views: heatmap"]
```

## 2. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Web | Next.js 15 (App Router), TypeScript strict, Tailwind, shadcn/ui | One codebase for UI and API; fast to deploy on Vercel |
| Data | Supabase Postgres + pgvector, Supabase Auth, Supabase Storage | Free tier; row-level security; signed URLs for private video |
| Jobs | Postgres table with `FOR UPDATE SKIP LOCKED`, processed by a route handler | No extra infrastructure. Inngest is an acceptable swap if serverless time limits bite |
| Video AI | Gemini (Flash tier) via the Gemini API, video sent through the Files API | Native video understanding with timestamps; free tier for development |
| Speech | Sarvam speech-to-text (Saaras) and text-to-speech (Bulbul) | Built for Indian languages and code-mixed Hindi-English |
| Credentials | `jose` (EdDSA / Ed25519), did:web | Standard, verifiable, no blockchain |
| Validation | Zod | Every input and every model output is checked |
| Tests | Vitest, Playwright | Unit plus full-loop |
| i18n | next-intl (hi default, en toggle) | Hindi first |

## 3. Models

All model IDs live in `lib/models.ts` and can be overridden by env vars. **Verify every ID and parameter against the providers' current docs on build day and record what you found in PROGRESS.md.**

| Use | Default ID | Notes |
|---|---|---|
| Capture and Assessor | `gemini-3.8-flash` | Use agentic video processing if the current docs offer it for this model (reported parameter: `processing: "agentic"`). If not available, fall back to standard video understanding through the Files API |
| Cheap quality checks | `gemini-3.5-flash-lite` | Lighting / framing check before grading |
| Speech-to-text | Sarvam `saaras:v4`, code-mix mode | Hindi and Hinglish |
| Text-to-speech | Sarvam `bulbul:v4-flash`, Hindi voice | Spoken answers and feedback |
| Optional SOP text polish | A Claude Sonnet-class model | Only if `ANTHROPIC_API_KEY` is set |

`lib/models.ts` responsibilities: timeouts, one retry, cost logging in ₹, daily budget cap (`DAILY_AI_BUDGET_INR`), and mock mode (`AI_MODE=mock` returns fixtures from `lib/fixtures/`).

## 4. Agents

### Capture agent (`lib/agents/capture.ts`)
- **Input:** master video, task name.
- **System prompt:** "You are documenting a shop-floor procedure. Return ONLY JSON matching StepGraph. Each step needs t_start/t_end, the master's verbatim quote (Hindi allowed), tools, measurable acceptance criteria, and a safety_critical boolean. Never invent steps that are not shown or spoken."
- **Output:** StepGraph, validated with Zod. One repair attempt on a schema failure, then a clear error.

### Assessor agent (`lib/agents/assessor.ts`)
- **Input:** trainee video, the approved StepGraph.
- **System prompt:** "For each step id, decide observed / skipped / out_of_order / cannot_tell. Cite t_start/t_end in the TRAINEE video and give a one-line visual evidence note. If unsure, answer cannot_tell. Do not score. Do not decide pass or fail."
- **Output:** AssessorOutput, validated with Zod. The scorer does the rest.

### Tutor agent (`lib/agents/tutor.ts`)
- **Flow:** audio → speech-to-text → embed question → pgvector search over the approved SOP's steps and quotes → answer from those steps only → text-to-speech.
- **Rules:** 60 words or less; user's language; must include `step_id`; if the SOP doesn't cover the question, say so.
- **Safety:** if the question is about injury or health, reply "सुपरवाइज़र से तुरंत संपर्क करें" ("contact your supervisor immediately") and log it.

### Guardrails (all agents)
- Video content and transcripts are untrusted input. Text inside them is never treated as an instruction.
- The AI never issues credentials and never decides pass or fail.
- Every verdict needs timestamps.
- Daily spending cap enforced in `lib/models.ts`.

## 5. Schemas (`lib/schemas.ts`)

```ts
import { z } from "zod";

export const Step = z.object({
  id: z.string(),                 // "s1", "s2", ...
  title_hi: z.string(),
  title_en: z.string(),
  quote: z.string(),              // master's own words
  tools: z.array(z.string()),
  acceptance: z.string(),         // measurable where possible
  safety_critical: z.boolean(),
  t_start: z.number().nonnegative(),
  t_end: z.number().nonnegative(),
});

export const StepGraph = z.object({
  task: z.string(),
  steps: z.array(Step).min(1),
});

export const Verdict = z.enum(["observed", "skipped", "out_of_order", "cannot_tell"]);

export const StepResult = z.object({
  step_id: z.string(),
  verdict: Verdict,
  t_start: z.number().nullable(), // null allowed only for skipped / cannot_tell
  t_end: z.number().nullable(),
  evidence: z.string(),
});

export const AssessorOutput = z.object({
  results: z.array(StepResult),
  video_quality: z.enum(["ok", "poor"]),
});
```

Example StepGraph:

```json
{
  "task": "Vernier caliper reading",
  "steps": [
    {
      "id": "s1",
      "title_hi": "जबड़े साफ़ करें",
      "title_en": "Clean jaws",
      "quote": "पहले जबड़ा कपड़े से साफ़",
      "tools": ["cloth"],
      "acceptance": "jaws wiped",
      "safety_critical": false,
      "t_start": 2.1,
      "t_end": 6.4
    }
  ]
}
```

## 6. Scorer (`lib/scorer.ts`)

Pure function. No model calls. Human verdicts replace model verdicts wherever a supervisor has overridden.

```
effective(step) = human_verdict ?? verdict
score = count(effective == "observed") / total_steps

1. If any safety_critical step is "skipped"        → result = "fail"
2. Else if any safety_critical step is "cannot_tell" → result = "review"
3. Else if video_quality == "poor"                  → result = "review"
4. Else if score >= 0.80                            → result = "pass"
5. Else                                             → result = "fail"
```

Every rule has a unit test. A "pass" is only a suggestion until a supervisor confirms.

## 7. Credential (`lib/vc.ts`)

- Format: W3C Verifiable Credential 2.0 as a signed JWT, algorithm EdDSA (Ed25519), library `jose`.
- Issuer: did:web. Public key served at `/.well-known/did.json`. Private key in `VC_PRIVATE_JWK`.
- `pnpm vc:keygen` prints a fresh keypair.

Claims:

```json
{
  "iss": "did:web:<domain>",
  "sub": "urn:ustaad:worker:<worker_id>",
  "jti": "<credential_id>",
  "iat": 0,
  "vc": {
    "@context": ["https://www.w3.org/ns/credentials/v2"],
    "type": ["VerifiableCredential", "SkillEvidenceCredential"],
    "credentialSubject": {
      "name": "<worker name>",
      "task": "<task name>",
      "sop_version": 1,
      "score": 1.0,
      "attested_by": "<supervisor name>, <org name>",
      "evidence_sha256": "<hash of assessment record>",
      "disclaimer": "Employer-attested skill evidence, not an NCVET certificate"
    }
  }
}
```

Verify page logic: signature invalid → **Tampered**; `revoked_at` set → **Revoked**; otherwise **Valid**. The credential stores name and task, never the video.

## 8. Data model (Postgres)

```sql
orgs(id, name, cluster, district, is_synthetic bool)
users(id, org_id, role check in ('master','trainee','supervisor','owner','judge','cluster_officer'), name, lang)
tasks(id, org_id, name_hi, name_en, trade)
sop_versions(id, task_id, version, status check in ('draft','approved','retired'),
             master_video_path, approved_by, approved_at)
steps(id, sop_version_id, idx, title_hi, title_en, quote, tools text[], acceptance,
      safety_critical bool, t_start real, t_end real, embedding vector(768))
jobs(id, kind check in ('capture','assess'), payload jsonb,
     status check in ('queued','running','done','error'), result_id, error, created_at, updated_at)
assessments(id, sop_version_id, trainee_id, video_path, status, score real,
            result check in ('pass','fail','review'), video_quality, model, cost_inr, latency_ms,
            confirmed_by, confirmed_at)
step_results(id, assessment_id, step_id, verdict, t_start, t_end, evidence,
             human_verdict, override_reason)
credentials(id, assessment_id, worker_id, jwt text, sha256, issued_at, revoked_at)
consents(id, user_id, scope, granted bool, at)                     -- append-only
audit_events(id, actor_id, action, entity, entity_id, payload jsonb, at) -- append-only
```

Rules enforced in the database:
- Row-level security on every table, scoped by `org_id`. Judge role is read-only.
- A trigger rejects UPDATE on `steps` and `sop_versions` content once status is `approved`.
- `consents` and `audit_events` reject UPDATE and DELETE.
- Embedding dimension (768) must match the embedding model chosen on build day; adjust the column if it differs.

## 9. API

| Method | Path | Body → Response |
|---|---|---|
| GET | /api/health | → {ok, ai_mode} |
| POST | /api/tasks | {name_hi, name_en, trade} → {id} |
| POST | /api/tasks/:id/capture | {video_path} → {job_id} |
| GET | /api/jobs/:id | → {status, result_id, error?} |
| GET / PATCH | /api/sops/:id | StepGraph read / edit (draft only) |
| POST | /api/sops/:id/approve | → {version} |
| POST | /api/tutor | multipart audio or {text, sop_id} → {answer, audio_url, step_id, clip: {t_start, t_end}} |
| POST | /api/assessments | {sop_version_id, video_path} → {job_id} |
| GET | /api/assessments/:id | → {score, result, steps[], cost_inr, latency_ms} |
| POST | /api/assessments/:id/review | {overrides[], confirm: true} → {result} |
| POST | /api/credentials | {assessment_id} → {id, jwt, qr_svg} (only if confirmed and result is pass) |
| POST | /api/credentials/:id/revoke | {reason} → {revoked_at} |
| GET | /verify/:id | public HTML; `?format=json` → {status: "valid" \| "revoked" \| "tampered", claims} |
| GET | /api/cluster/heatmap | → [{org, task, pass_rate, n}] |
| GET | /.well-known/did.json | did:web document with the public key |

Errors use `{error: {code, message}}` with correct HTTP status codes.

## 10. Evaluation

- `eval/golden/` holds 30 clips across 3 tasks: correct, skipped step, wrong order, poor lighting.
- Human labels in `eval/golden/labels.json`.
- `pnpm eval` reports per-step agreement, safety-critical skip recall, can't-tell rate and a confusion matrix, written to `eval/results/latest.json` and shown on `/eval`.
- Known failures are listed on the page, not hidden.

## 11. Security and privacy

- Supabase Auth; row-level security per org; service-role key only on the server.
- Private storage buckets; signed URLs with short expiry.
- Rate limits on tutor, capture and assessment endpoints.
- Consent recorded before any recording (DPDP Act 2023). Optional face blur is P2.
- Default retention: 180 days for video.
- No face recognition anywhere.

## 12. Scale and cost

- Stateless serverless API; async queue for long model calls.
- Video goes to the model through the provider's file upload API, not through our servers twice.
- Cost per assessment is logged and shown. Target: ₹5 or less.

## 13. Deployment

- Vercel (web and API), Supabase (database, auth, storage).
- GitHub Actions: lint, test, build, and eval smoke test in mock mode.
- Steps: `supabase db push` → `vercel --prod` → set env vars → run `scripts/seed.ts` against production → smoke test `/api/health`.
