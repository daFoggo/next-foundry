import { createHash, randomBytes } from "node:crypto"

/** A PKCE pair (S256) and the `state` that names its cookie. */
export function createPkce() {
  const codeVerifier = randomBytes(32).toString("base64url")
  return {
    codeVerifier,
    codeChallenge: createHash("sha256")
      .update(codeVerifier)
      .digest("base64url"),
    state: randomBytes(24).toString("base64url"),
  }
}
