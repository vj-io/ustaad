import { describe, expect, it } from "vitest";
import { didDocument, generateVcKey, issueCredential, verifyCredential } from "@/lib/vc";

const claims = { worker_id: "w1", name: "Sunita (synthetic)", task: "Vernier caliper reading", sop_version: 1, score: 1, attested_by: "Demo supervisor, Demo org", evidence_sha256: "ab".repeat(32) };

describe("vc", async () => {
  const keys = { privateJwk: await generateVcKey(), issuer: "did:web:example.test" };
  it("valid credential verifies", async () => {
    const jwt = await issueCredential("c1", claims, keys);
    const r = await verifyCredential("c1", jwt, keys, null);
    expect(r.status).toBe("valid");
    expect(JSON.stringify(r.claims)).toContain("not an NCVET certificate");
  });
  it("tampered payload is detected", async () => {
    const jwt = await issueCredential("c1", claims, keys);
    const [h, p, s] = jwt.split(".");
    const body = JSON.parse(Buffer.from(p, "base64url").toString());
    body.vc.credentialSubject.score = 0.1;
    const forged = [h, Buffer.from(JSON.stringify(body)).toString("base64url"), s].join(".");
    expect((await verifyCredential("c1", forged, keys, null)).status).toBe("tampered");
  });
  it("token signed by another key is tampered", async () => {
    const other = { privateJwk: await generateVcKey(), issuer: keys.issuer };
    const jwt = await issueCredential("c1", claims, other);
    expect((await verifyCredential("c1", jwt, keys, null)).status).toBe("tampered");
  });
  it("token for a different id is tampered", async () => {
    const jwt = await issueCredential("c2", claims, keys);
    expect((await verifyCredential("c1", jwt, keys, null)).status).toBe("tampered");
  });
  it("revoked credential shows revoked", async () => {
    const jwt = await issueCredential("c1", claims, keys);
    expect((await verifyCredential("c1", jwt, keys, "2026-11-30T00:00:00Z")).status).toBe("revoked");
  });
  it("did document exposes only the public key", () => {
    const doc = didDocument(keys);
    expect(JSON.stringify(doc)).not.toContain('"d"');
    expect(doc.verificationMethod[0].publicKeyJwk.x).toBe(keys.privateJwk.x);
  });
});

describe("keysFromEnv", () => {
  it("accepts base64-encoded JWK", async () => {
    const { keysFromEnv } = await import("@/lib/vc");
    const jwk = await generateVcKey();
    process.env.VC_PRIVATE_JWK = Buffer.from(JSON.stringify(jwk)).toString("base64");
    process.env.VC_ISSUER_DID = "did:web:example.test";
    expect(keysFromEnv().privateJwk.x).toBe(jwk.x);
    process.env.VC_PRIVATE_JWK = JSON.stringify(jwk);
    expect(keysFromEnv().privateJwk.x).toBe(jwk.x);
  });
});
