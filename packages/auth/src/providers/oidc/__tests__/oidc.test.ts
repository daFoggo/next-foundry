import { afterEach, describe, expect, it, vi } from "vitest"

import {
  isExpectedAuthError,
  isRejectedGrant,
  TokenError,
} from "../../../errors"
import { createOidcEngine, keycloakEndpoints } from "../engine"
import { createPkce } from "../../../pkce"
import { tokenRequest } from "../../../idp"
import { oidcSchema } from "../config"

const config = (extra: Record<string, string> = {}) =>
  oidcSchema.parse({
    AUTH_ISSUER: "http://idp.test/realms/foundry",
    AUTH_CLIENT_ID: "web",
    AUTH_CLIENT_SECRET: "s",
    ...extra,
  })

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

afterEach(() => vi.unstubAllGlobals())

describe("endpoints and PKCE", () => {
  it("derives Keycloak's endpoints from the realm URL", () => {
    expect(keycloakEndpoints("http://idp.test/realms/foundry/").token).toBe(
      "http://idp.test/realms/foundry/protocol/openid-connect/token"
    )
  })

  it("makes an S256 challenge from the verifier", async () => {
    const { codeVerifier, codeChallenge, state } = createPkce()
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(codeVerifier)
    )
    expect(Buffer.from(digest).toString("base64url")).toBe(codeChallenge)
    expect(state).toMatch(/^[\w-]{20,}$/)
  })
})

describe("authorization URL", () => {
  it("adds Keycloak's hints and the generic parameters", async () => {
    const engine = createOidcEngine(config(), "keycloak")
    const url = new URL(
      await engine.authorizationUrl!({
        redirectUri: "http://app/auth/callback",
        state: "st",
        codeChallenge: "ch",
        options: {
          provider: "google",
          action: "UPDATE_PASSWORD",
          locale: "vi",
          reauth: true,
        },
      })
    )
    const p = url.searchParams
    expect(url.pathname).toBe("/realms/foundry/protocol/openid-connect/auth")
    expect(p.get("code_challenge_method")).toBe("S256")
    expect(p.get("kc_idp_hint")).toBe("google")
    expect(p.get("kc_action")).toBe("UPDATE_PASSWORD")
    expect(p.get("ui_locales")).toBe("vi")
    expect([p.get("prompt"), p.get("max_age")]).toEqual(["login", "0"])
  })

  it("uses discovery for a generic provider and drops Keycloak hints", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        json({
          issuer: "http://oidc.test",
          authorization_endpoint: "http://oidc.test/authorize",
          token_endpoint: "http://oidc.test/token",
          jwks_uri: "http://oidc.test/jwks",
        })
      )
    )
    const engine = createOidcEngine(
      config({ AUTH_ISSUER: "http://oidc.test" }),
      "oidc"
    )
    const url = new URL(
      await engine.authorizationUrl!({
        redirectUri: "http://app/cb",
        state: "st",
        codeChallenge: "ch",
        options: { provider: "google" },
      })
    )
    expect(url.origin + url.pathname).toBe("http://oidc.test/authorize")
    expect(url.searchParams.has("kc_idp_hint")).toBe(false)
  })
})

describe("token requests", () => {
  it("posts the grant with client credentials and parses the tokens", async () => {
    const fetchMock = vi.fn(async () =>
      json({ access_token: "a", refresh_token: "r", expires_in: 60 })
    )
    vi.stubGlobal("fetch", fetchMock)
    const tokens = await createOidcEngine(config(), "keycloak").exchangeCode!({
      code: "c",
      codeVerifier: "v",
      redirectUri: "http://app/cb",
    })
    expect(tokens).toMatchObject({
      access_token: "a",
      refresh_token: "r",
      expires_in: 60,
    })
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const body = new URLSearchParams(init.body as string)
    expect(body.get("grant_type")).toBe("authorization_code")
    expect(body.get("client_secret")).toBe("s")
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it("maps an IdP error to a TokenError that tells rejection from outage", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ error: "invalid_grant" }, 400))
    )
    const error = await tokenRequest("http://idp.test/token", {}, 1000).catch(
      (e) => e
    )
    expect(error).toBeInstanceOf(TokenError)
    expect(isRejectedGrant(error)).toBe(true)
    expect(isExpectedAuthError(error)).toBe(true)

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({}, 503))
    )
    const outage = await tokenRequest("http://idp.test/token", {}, 1000).catch(
      (e) => e
    )
    expect(isRejectedGrant(outage)).toBe(false)
    expect(isExpectedAuthError(outage)).toBe(false)
  })

  it("turns a network failure into an AuthError that does not leak the URL path", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed")
      })
    )
    const error = await tokenRequest(
      "http://idp.test/secret/path",
      {},
      1000
    ).catch((e) => e)
    expect(error.message).toBe("Identity provider unreachable (idp.test)")
    expect(isExpectedAuthError(error)).toBe(false)
  })

  it("refuses grants that AUTH_GRANTS does not enable", async () => {
    const engine = createOidcEngine(config(), "keycloak")
    expect(engine.capabilities).toMatchObject({
      password: false,
      device: false,
      service: false,
    })
    await expect(engine.password!("u", "p")).rejects.toThrow(/AUTH_GRANTS/)
    const enabled = createOidcEngine(
      config({ AUTH_GRANTS: "password,client_credentials,device" }),
      "keycloak"
    )
    expect(enabled.capabilities).toMatchObject({
      password: true,
      device: true,
      service: true,
    })
  })

  it("shares one refresh between concurrent callers", async () => {
    const fetchMock = vi.fn(async () =>
      json({ access_token: "a", expires_in: 60 })
    )
    vi.stubGlobal("fetch", fetchMock)
    const engine = createOidcEngine(config(), "keycloak")
    const [a, b] = await Promise.all([
      engine.refresh("same"),
      engine.refresh("same"),
    ])
    expect(a.access_token).toBe("a")
    expect(a).toBe(b)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
