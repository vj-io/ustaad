import { SignJWT, exportJWK, generateKeyPair, importJWK, jwtVerify, type JWK } from "jose";
import { createHash } from "node:crypto";

export const DISCLAIMER = "Employer-attested skill evidence, not an NCVET certificate";

export interface SkillClaims {
  worker_id: string;
  name: string;
  task: string;
  sop_version: number;
  score: number;
  attested_by: string;
  evidence_sha256: string;
}

export interface VcKeys {
  privateJwk: JWK;
  issuer: string;
}

export function sha256(data: string): string {
  return createHash("sha256").update(data).digest("hex");
}

export function publicJwk(privateJwk: JWK): JWK {
  return { kty: privateJwk.kty, crv: privateJwk.crv, x: privateJwk.x, kid: privateJwk.kid };
}

export async function generateVcKey(): Promise<JWK> {
  const { privateKey } = await generateKeyPair("EdDSA", { crv: "Ed25519", extractable: true });
  const jwk = await exportJWK(privateKey);
  return { ...jwk, kid: "key-1" };
}

export function keysFromEnv(): VcKeys {
  const raw = process.env.VC_PRIVATE_JWK;
  // On Render the did:web issuer must match the serving host, which Render provides; elsewhere use VC_ISSUER_DID.
  const host = process.env.RENDER_EXTERNAL_HOSTNAME;
  const issuer = host ? `did:web:${host}` : process.env.VC_ISSUER_DID;
  if (!raw || !issuer) throw new Error("VC_PRIVATE_JWK and VC_ISSUER_DID must be set (pnpm vc:keygen)");
  // Accepts the JWK as JSON or base64-encoded JSON (some env tooling splits values on commas).
  const json = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
  return { privateJwk: JSON.parse(json) as JWK, issuer };
}

export async function issueCredential(id: string, c: SkillClaims, keys: VcKeys): Promise<string> {
  const key = await importJWK(keys.privateJwk, "EdDSA");
  return new SignJWT({
    vc: {
      "@context": ["https://www.w3.org/ns/credentials/v2"],
      type: ["VerifiableCredential", "SkillEvidenceCredential"],
      credentialSubject: {
        name: c.name,
        task: c.task,
        sop_version: c.sop_version,
        score: c.score,
        attested_by: c.attested_by,
        evidence_sha256: c.evidence_sha256,
        disclaimer: DISCLAIMER,
      },
    },
  })
    .setProtectedHeader({ alg: "EdDSA", typ: "JWT", kid: `${keys.issuer}#${keys.privateJwk.kid ?? "key-1"}` })
    .setIssuer(keys.issuer)
    .setSubject(`urn:ustaad:worker:${c.worker_id}`)
    .setJti(id)
    .setIssuedAt()
    .sign(key);
}

export type VerifyStatus = "valid" | "revoked" | "tampered";

export async function verifyCredential(
  id: string,
  jwt: string,
  keys: VcKeys,
  revokedAt: string | null,
): Promise<{ status: VerifyStatus; claims: Record<string, unknown> | null }> {
  try {
    const key = await importJWK(publicJwk(keys.privateJwk), "EdDSA");
    const { payload } = await jwtVerify(jwt, key, { issuer: keys.issuer, algorithms: ["EdDSA"] });
    if (payload.jti !== id) return { status: "tampered", claims: null };
    return { status: revokedAt ? "revoked" : "valid", claims: payload as Record<string, unknown> };
  } catch {
    return { status: "tampered", claims: null };
  }
}

export function didDocument(keys: VcKeys) {
  const kid = `${keys.issuer}#${keys.privateJwk.kid ?? "key-1"}`;
  return {
    "@context": ["https://www.w3.org/ns/did/v1", "https://w3id.org/security/suites/jws-2020/v1"],
    id: keys.issuer,
    verificationMethod: [{ id: kid, type: "JsonWebKey2020", controller: keys.issuer, publicKeyJwk: publicJwk(keys.privateJwk) }],
    assertionMethod: [kid],
  };
}
