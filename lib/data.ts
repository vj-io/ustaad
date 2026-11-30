import { getJson, listJson, listKeys, newId, putOnce } from "./store";
import { score, type ScoreResult } from "./scorer";
import { SEEDED_SOPS, seededSop, type Sop } from "./sops";
import type { AssessorOutput, Mode, Override, Segment, Step, Verdict } from "./schemas";
import { issueCredential, keysFromEnv, sha256, verifyCredential, type VerifyStatus } from "./vc";
import { DEMO_ORG, SUPERVISOR_NAME } from "./role";

export interface Assessment extends AssessorOutput {
  id: string;
  sop_id: string;
  sop_version: number;
  task_name_hi: string;
  task_name_en: string;
  trainee_name: string;
  mode: Mode;
  clip: string | null;
  video_url: string | null;
  segments: Segment[];
  score: number;
  result: ScoreResult;
  cost_inr: number;
  latency_ms: number;
  created_at: string;
}

export interface Review {
  assessment_id: string;
  overrides: Override[];
  confirmed_by: string;
  confirmed_at: string;
  score: number;
  result: ScoreResult;
}

export interface CredentialRecord {
  id: string;
  assessment_id: string;
  worker_name: string;
  task: string;
  sop_version: number;
  jwt: string;
  sha256: string;
  issued_at: string;
}

export class DomainError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export async function audit(action: string, entity: string, entity_id: string, payload: Record<string, unknown> = {}, actor = "demo") {
  await putOnce(`audit/${Date.now()}-${newId()}`, { action, entity, entity_id, payload, actor, at: new Date().toISOString() });
}

export async function recordConsent(scope: string, actor: string) {
  const id = `${Date.now()}-${newId()}`;
  await putOnce(`consents/${id}`, { scope, actor, granted: true, at: new Date().toISOString() });
  return id;
}

/* ---------- SOPs: seeded v1 from code; every saved edit is a new immutable version ---------- */

interface StoredSopVersion extends Omit<Sop, "status" | "approved_by" | "approved_at"> {
  created_at: string;
}
interface Approval {
  sop_id: string;
  version: number;
  approved_by: string;
  approved_at: string;
}

async function storedVersions(id: string): Promise<number[]> {
  const keys = await listKeys(`sops/${id}/`);
  return keys.map((k) => Number(k.split("/v").pop())).filter(Number.isFinite).sort((a, b) => a - b);
}

export async function getSop(id: string, version?: number): Promise<Sop | null> {
  const versions = await storedVersions(id);
  const seeded = seededSop(id);
  const v = version ?? (versions.length ? versions[versions.length - 1] : seeded ? 1 : undefined);
  if (v === undefined) return null;
  if (v === 1 && seeded) return seeded;
  const stored = await getJson<StoredSopVersion>(`sops/${id}/v${v}`);
  if (!stored) return null;
  const approval = await getJson<Approval>(`approvals/${id}-v${v}`);
  return { ...stored, status: approval ? "approved" : "draft", approved_by: approval?.approved_by, approved_at: approval?.approved_at };
}

/** Latest approved version (what the tutor and assessor use). */
export async function getApprovedSop(id: string): Promise<Sop | null> {
  const versions = await storedVersions(id);
  for (const v of [...versions].reverse()) {
    const sop = await getSop(id, v);
    if (sop?.status === "approved") return sop;
  }
  return seededSop(id) ?? null;
}

export async function listSops(): Promise<Sop[]> {
  const keys = await listKeys("sops/");
  const ids = [...new Set(keys.map((k) => k.split("/")[1]))].filter((id) => !seededSop(id));
  const custom = (await Promise.all(ids.map((id) => getSop(id)))).filter((s): s is Sop => s !== null);
  const seeded = await Promise.all(SEEDED_SOPS.map((s) => getSop(s.id)));
  return [...seeded.filter((s): s is Sop => s !== null), ...custom];
}

/** Saves edited steps as the next version (draft). Approved versions are never touched. */
export async function saveSopVersion(base: Sop, steps: Step[]): Promise<Sop> {
  const versions = await storedVersions(base.id);
  const next = Math.max(base.version, ...versions, base.seeded ? 1 : 0) + 1;
  const { status: _s, approved_by: _a, approved_at: _t, ...rest } = base;
  void _s; void _a; void _t;
  await putOnce(`sops/${base.id}/v${next}`, { ...rest, version: next, steps, seeded: false, created_at: new Date().toISOString() });
  await audit("sop.save", "sop", `${base.id}-v${next}`);
  return (await getSop(base.id, next))!;
}

export async function createDraftSop(sop: Omit<Sop, "status" | "version" | "seeded">): Promise<Sop> {
  await putOnce(`sops/${sop.id}/v1`, { ...sop, version: 1, seeded: false, created_at: new Date().toISOString() });
  await audit("sop.create", "sop", `${sop.id}-v1`);
  return (await getSop(sop.id, 1))!;
}

export async function approveSop(id: string, version: number): Promise<Sop> {
  const sop = await getSop(id, version);
  if (!sop) throw new DomainError(404, "not_found", "SOP version not found");
  if (sop.status === "approved") throw new DomainError(409, "already_approved", "This version is already approved and locked");
  await putOnce(`approvals/${id}-v${version}`, { sop_id: id, version, approved_by: SUPERVISOR_NAME, approved_at: new Date().toISOString() });
  await audit("sop.approve", "sop", `${id}-v${version}`);
  return (await getSop(id, version))!;
}

/* ---------- Assessments ---------- */

export async function createAssessment(input: {
  sop: Sop;
  output: AssessorOutput;
  mode: Mode;
  trainee_name: string;
  clip: string | null;
  video_url: string | null;
  segments: Segment[];
  cost_inr: number;
  latency_ms: number;
}): Promise<Assessment> {
  const s = score({ steps: input.sop.steps, results: input.output.results, video_quality: input.output.video_quality });
  const a: Assessment = {
    id: newId(),
    sop_id: input.sop.id,
    sop_version: input.sop.version,
    task_name_hi: input.sop.name_hi,
    task_name_en: input.sop.name_en,
    trainee_name: input.trainee_name,
    mode: input.mode,
    clip: input.clip,
    video_url: input.video_url,
    segments: input.segments,
    results: input.output.results,
    video_quality: input.output.video_quality,
    score: s.score,
    result: s.result,
    cost_inr: input.cost_inr,
    latency_ms: input.latency_ms,
    created_at: new Date().toISOString(),
  };
  await putOnce(`assessments/${a.id}`, a);
  await audit("assessment.create", "assessment", a.id, { mode: a.mode, result: a.result });
  return a;
}

export const getAssessment = (id: string) => getJson<Assessment>(`assessments/${id}`);
export const getReview = (id: string) => getJson<Review>(`reviews/${id}`);
export const listAssessments = () => listJson<Assessment>("assessments/");

export async function reviewAssessment(id: string, overrides: Override[]): Promise<Review> {
  const a = await getAssessment(id);
  if (!a) throw new DomainError(404, "not_found", "Assessment not found");
  if (await getReview(id)) throw new DomainError(409, "already_reviewed", "This assessment is already confirmed");
  const sop = await getSop(a.sop_id, a.sop_version);
  if (!sop) throw new DomainError(404, "not_found", "SOP version not found");
  const human: Record<string, Verdict> = Object.fromEntries(overrides.map((o) => [o.step_id, o.human_verdict]));
  const s = score({ steps: sop.steps, results: a.results, video_quality: a.video_quality, human });
  const r: Review = { assessment_id: id, overrides, confirmed_by: SUPERVISOR_NAME, confirmed_at: new Date().toISOString(), score: s.score, result: s.result };
  await putOnce(`reviews/${id}`, r);
  for (const o of overrides) await audit("review.override", "assessment", id, { ...o });
  await audit("review.confirm", "assessment", id, { result: s.result });
  return r;
}

/* ---------- Credentials ---------- */

export async function issueForAssessment(assessmentId: string): Promise<CredentialRecord> {
  const a = await getAssessment(assessmentId);
  if (!a) throw new DomainError(404, "not_found", "Assessment not found");
  const review = await getReview(assessmentId);
  if (!review) throw new DomainError(409, "not_confirmed", "A supervisor must confirm the assessment first");
  if (review.result !== "pass") throw new DomainError(409, "not_pass", "Only a confirmed pass can be credentialed");
  const existing = (await listJson<CredentialRecord>("credentials/")).find((c) => c.assessment_id === assessmentId);
  if (existing) return existing;
  const id = newId();
  const evidence = sha256(JSON.stringify({ assessment: a, review }));
  const jwt = await issueCredential(
    id,
    { worker_id: sha256(a.trainee_name).slice(0, 12), name: a.trainee_name, task: a.task_name_en, sop_version: a.sop_version, score: review.score, attested_by: `${SUPERVISOR_NAME}, ${DEMO_ORG}`, evidence_sha256: evidence },
    keysFromEnv(),
  );
  const rec: CredentialRecord = { id, assessment_id: assessmentId, worker_name: a.trainee_name, task: a.task_name_en, sop_version: a.sop_version, jwt, sha256: sha256(jwt), issued_at: new Date().toISOString() };
  await putOnce(`credentials/${id}`, rec);
  await audit("credential.issue", "credential", id, { assessment_id: assessmentId });
  return rec;
}

export const getCredential = (id: string) => getJson<CredentialRecord>(`credentials/${id}`);

export async function revokeCredential(id: string, reason: string) {
  if (!(await getCredential(id))) throw new DomainError(404, "not_found", "Credential not found");
  const revoked_at = new Date().toISOString();
  await putOnce(`revocations/${id}`, { credential_id: id, reason, revoked_at });
  await audit("credential.revoke", "credential", id, { reason });
  return { revoked_at };
}

/** Verifies the presented token (from the QR) statelessly, or the stored one; revocation is looked up by id. */
export async function verifyById(id: string, presentedJwt?: string): Promise<{ status: VerifyStatus | "not_found"; claims: Record<string, unknown> | null; revoked_at: string | null }> {
  const rec = await getCredential(id);
  if (!rec && !presentedJwt) return { status: "not_found", claims: null, revoked_at: null };
  const rev = await getJson<{ revoked_at: string }>(`revocations/${id}`);
  const r = await verifyCredential(id, presentedJwt ?? rec!.jwt, keysFromEnv(), rev?.revoked_at ?? null);
  return { ...r, revoked_at: rev?.revoked_at ?? null };
}
