import { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet } from "jose"
import { describe, expect, it } from "vitest"

import { getPath, toRoles, verifyAccessToken } from "../claims"

const issuer = "http://idp.test/realms/foundry"
const secret = new TextEncoder().encode("0123456789abcdef0123456789abcdef")

const sign = (claims: Record<string, unknown>, exp = "5m") =>
  new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(issuer)
    .setSubject("u1")
    .setExpirationTime(exp)
    .sign(secret)

const base = { key: secret, issuer, roles: () => ["r"] }

describe("verifyAccessToken", () => {
  it("returns the claims and the roles the app maps", async () => {
    const token = await sign({ email: "a@b.c", preferred_username: "ann" })
    expect(await verifyAccessToken(token, base)).toMatchObject({
      userId: "u1",
      name: "ann",
      email: "a@b.c",
      roles: ["r"],
    })
  })

  it("verifies an RS256 token against a JWKS", async () => {
    const { publicKey, privateKey } = await generateKeyPair("RS256")
    const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" }
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setIssuer(issuer)
      .setSubject("u2")
      .setExpirationTime("5m")
      .sign(privateKey)
    const claims = await verifyAccessToken(token, {
      ...base,
      key: createLocalJWKSet({ keys: [jwk] }),
    })
    expect(claims?.userId).toBe("u2")
  })

  it("rejects a wrong issuer, an expired token, a bad signature and no expiry", async () => {
    expect(
      await verifyAccessToken(await sign({}), {
        ...base,
        issuer: "http://other",
      })
    ).toBeNull()
    expect(await verifyAccessToken(await sign({}, "-1m"), base)).toBeNull()
    expect(
      await verifyAccessToken(await sign({}), {
        ...base,
        key: new TextEncoder().encode("another-secret-another-secret-xx"),
      })
    ).toBeNull()
    const noExp = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer(issuer)
      .setSubject("u1")
      .sign(secret)
    expect(await verifyAccessToken(noExp, base)).toBeNull()
  })

  it("enforces the authorized party and the Bearer type when asked", async () => {
    const opts = { ...base, authorizedParty: "web", requireBearerType: true }
    expect(
      await verifyAccessToken(await sign({ azp: "web", typ: "Bearer" }), opts)
    ).not.toBeNull()
    expect(
      await verifyAccessToken(await sign({ azp: "other" }), opts)
    ).toBeNull()
    expect(await verifyAccessToken(await sign({}), opts)).toBeNull()
    expect(
      await verifyAccessToken(await sign({ azp: "web", typ: "Refresh" }), opts)
    ).toBeNull()
  })
})

describe("roles helpers", () => {
  it("follows dot paths and accepts arrays or space-separated strings", () => {
    const token = {
      realm_access: { roles: ["admin", 1, "member"] },
      scope: "a b",
    }
    expect(toRoles(getPath(token, "realm_access.roles"))).toEqual([
      "admin",
      "member",
    ])
    expect(toRoles(getPath(token, "scope"))).toEqual(["a", "b"])
    expect(toRoles(getPath(token, "missing.deep"))).toEqual([])
  })
})
