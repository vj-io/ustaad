import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { generateVcKey } from "../lib/vc";

/** Prints a fresh Ed25519 keypair as env lines. With --write, appends to .env.local if no key is set there. */
async function main() {
  const jwk = await generateVcKey();
  const issuer = process.env.VC_ISSUER_DID ?? "did:web:localhost%3A3000";
  const lines = `VC_PRIVATE_JWK='${JSON.stringify(jwk)}'\nVC_ISSUER_DID=${issuer}\n`;
  if (process.argv.includes("--write")) {
    const env = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
    if (/^VC_PRIVATE_JWK=/m.test(env)) {
      console.log(".env.local already has VC_PRIVATE_JWK; not changed");
      return;
    }
    appendFileSync(".env.local", `${env && !env.endsWith("\n") ? "\n" : ""}${lines}`);
    console.log("Wrote a dev keypair to .env.local (public x:", jwk.x, ")");
    return;
  }
  process.stdout.write(lines);
}
main();
