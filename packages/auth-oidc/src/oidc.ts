import { createHash, randomBytes } from "node:crypto"
import { createRemoteJWKSet } from "jose"

import { getPath, toRoles, verifyAccessToken } from "../claims"
import type { AuthConfig } from "../config"
import type { Engine } from "../engine"
import { AuthError } from "../errors"
import { idpFetch, parseTokens, tokenRequest } from "../idp"
import type { DeviceCodeStart, TokenSet } from "../types"

type OidcConfig = Extract<AuthConfig, { AUTH_PROVIDER: "oidc" | "keycloak" }>

export type Endpoints = {
  authorization: string
  token: string
  jwks: string
  userinfo?: string
  endSession?: string
  revocation?: string
  deviceAuthorization?: string
}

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

/** Keycloak's endpoints follow from the realm URL; no discovery call at startup. */
export function keycloakEndpoints(issuer: string): Endpoints {
  const base = `${issuer.replace(/\/+$/, "")}/protocol/openid-connect`
  return {
    authorization: `${base}/auth`,
    token: `${base}/token`,
    jwks: `${base}/certs`,
    userinfo: `${base}/userinfo`,
    endSession: `${base}/logout`,
    revocation: `${base}/revoke`,
    deviceAuthorization: `${base}/auth/device`,
  }
}

const DISCOVERY_TTL_MS = 60 * 60 * 1000
const discovered = new Map<string, { at: number; endpoints: Endpoints }>()

/** The provider's `.well-known/openid-configuration`, cached for an hour. */
export async function discover(
  issuer: string,
  timeoutMs: number
): Promise<Endpoints> {
  const hit = discovered.get(issuer)
  if (hit && Date.now() - hit.at < DISCOVERY_TTL_MS) return hit.endpoints

  const url = `${issuer.replace(/\/+$/, "")}/.well-known/openid-configuration`
  const res = await idpFetch(
    url,
    { headers: { Accept: "application/json" } },
    timeoutMs
  )
  if (!res.ok)
    throw new AuthError(
      `OIDC discovery failed (${res.status}) at ${new URL(url).host}`
    )
  const doc = (await res.json().catch(() => null)) as Record<
    string,
    unknown
  > | null
  const text = (key: string) =>
    typeof doc?.[key] === "string" ? (doc[key] as string) : undefined

  const authorization = text("authorization_endpoint")
  const token = text("token_endpoint")
  const jwks = text("jwks_uri")
  if (!authorization || !token || !jwks)
    throw new AuthError("OIDC discovery document lacks a required endpoint")
  if (
    text("issuer") !== issuer.replace(/\/+$/, "") &&
    text("issuer") !== issuer
  )
    throw new AuthError("OIDC discovery issuer does not match AUTH_ISSUER")

  const endpoints: Endpoints = {
    authorization,
    token,
    jwks,
    userinfo: text("userinfo_endpoint"),
    endSession: text("end_session_endpoint"),
    revocation: text("revocation_endpoint"),
    deviceAuthorization: text("device_authorization_endpoint"),
  }
  discovered.set(issuer, { at: Date.now(), endpoints })
  return endpoints
}

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>()
function remoteJwks(url: string, timeoutMs: number) {
  let jwks = jwksCache.get(url)
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(url), { timeoutDuration: timeoutMs })
    jwksCache.set(url, jwks)
  }
  return jwks
}

// Refresh tokens are single use, but one page load fires several requests that carry the same cookie.
// The first refresh wins; the rest share its answer for a few seconds, per process.
const REFRESH_SHARE_MS = 10_000
const inFlight = new Map<string, Promise<TokenSet>>()

export function shareRefresh(
  refreshToken: string,
  run: () => Promise<TokenSet>
): Promise<TokenSet> {
  let shared = inFlight.get(refreshToken)
  if (!shared) {
    shared = run()
    inFlight.set(refreshToken, shared)
    // A failure must not be replayed. The share window starts when the answer arrives, so a slow provider
    // never lets a second refresh start.
    shared.then(
      () =>
        setTimeout(
          () => inFlight.delete(refreshToken),
          REFRESH_SHARE_MS
        ).unref?.(),
      () => inFlight.delete(refreshToken)
    )
  }
  return shared
}

/** `oidc` and `keycloak`: the same protocol client; Keycloak adds its hints, its roles and its `azp` rule. */
export function createOidcEngine(
  config: OidcConfig,
  flavor: "oidc" | "keycloak"
): Engine {
  const timeout = config.AUTH_TIMEOUT_MS
  const keycloak = flavor === "keycloak"
  const endpoints = (): Promise<Endpoints> =>
    keycloak
      ? Promise.resolve(keycloakEndpoints(config.AUTH_ISSUER))
      : discover(config.AUTH_ISSUER, timeout)
  const need = <K extends keyof Endpoints>(found: Endpoints, key: K) => {
    const value = found[key]
    if (!value)
      throw new AuthError(`The provider has no ${String(key)} endpoint`)
    return value
  }

  const client = () => ({
    client_id: config.AUTH_CLIENT_ID,
    ...(config.AUTH_CLIENT_SECRET
      ? { client_secret: config.AUTH_CLIENT_SECRET }
      : {}),
  })
  const grants = new Set<string>(config.AUTH_GRANTS)

  const rolesOf = (payload: Record<string, unknown>) => {
    if (config.AUTH_ROLES_CLAIM)
      return toRoles(getPath(payload, config.AUTH_ROLES_CLAIM))
    if (!keycloak) return toRoles(payload.roles)
    return [
      ...new Set([
        ...toRoles(getPath(payload, "realm_access.roles")),
        ...toRoles(
          getPath(payload, `resource_access.${config.AUTH_CLIENT_ID}.roles`)
        ),
      ]),
    ]
  }

  return {
    id: flavor,
    capabilities: {
      redirect: true,
      password: grants.has("password"),
      device: grants.has("device"),
      service: grants.has("client_credentials") && !!config.AUTH_CLIENT_SECRET,
    },

    async verify(accessToken) {
      let found: Endpoints
      try {
        found = await endpoints()
      } catch {
        return null
      }
      return verifyAccessToken(accessToken, {
        key: remoteJwks(found.jwks, timeout),
        issuer: config.AUTH_ISSUER.replace(/\/+$/, ""),
        audience: config.AUTH_AUDIENCE,
        authorizedParty: keycloak ? config.AUTH_CLIENT_ID : undefined,
        requireBearerType: keycloak,
        roles: rolesOf,
      })
    },

    async refresh(refreshToken) {
      const found = await endpoints()
      return shareRefresh(refreshToken, () =>
        tokenRequest(
          found.token,
          {
            grant_type: "refresh_token",
            refresh_token: refreshToken,
            ...client(),
          },
          timeout
        )
      )
    },

    async isActive(accessToken) {
      const found = await endpoints()
      if (!found.userinfo) return true
      try {
        const res = await idpFetch(
          found.userinfo,
          { headers: { Authorization: `Bearer ${accessToken}` } },
          timeout
        )
        return res.ok
      } catch {
        return false
      }
    },

    async logout(refreshToken) {
      const found = await endpoints()
      // Keycloak ends the SSO session at its logout endpoint; other providers revoke the refresh token (RFC 7009).
      const url = keycloak ? found.endSession : found.revocation
      if (!url) return
      const res = await idpFetch(
        url,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            ...client(),
            refresh_token: refreshToken,
          }).toString(),
        },
        timeout
      )
      // The caller still clears the local cookies; say so when the provider session survives.
      if (!res.ok)
        console.warn(
          `[auth] logout rejected (${res.status}): the provider session may still be active`
        )
    },

    async endSessionUrl(idToken, redirectTo) {
      const found = await endpoints()
      if (!found.endSession) return null
      const url = new URL(found.endSession)
      url.searchParams.set("client_id", config.AUTH_CLIENT_ID)
      url.searchParams.set("id_token_hint", idToken)
      url.searchParams.set("post_logout_redirect_uri", redirectTo)
      return url.toString()
    },

    async authorizationUrl({ redirectUri, state, codeChallenge, options }) {
      const url = new URL(need(await endpoints(), "authorization"))
      const set = (key: string, value: string) =>
        url.searchParams.set(key, value)
      set("client_id", config.AUTH_CLIENT_ID)
      set("response_type", "code")
      set("scope", config.AUTH_SCOPE)
      set("redirect_uri", redirectUri)
      set("state", state)
      set("code_challenge", codeChallenge)
      set("code_challenge_method", "S256")
      if (options.locale) set("ui_locales", options.locale)
      if (options.reauth) {
        set("prompt", "login")
        set("max_age", "0")
      }
      if (keycloak) {
        if (options.provider) set("kc_idp_hint", options.provider)
        if (options.action) set("kc_action", options.action)
      }
      return url.toString()
    },

    async exchangeCode({ code, codeVerifier, redirectUri }) {
      return tokenRequest(
        need(await endpoints(), "token"),
        {
          grant_type: "authorization_code",
          code,
          code_verifier: codeVerifier,
          redirect_uri: redirectUri,
          ...client(),
        },
        timeout
      )
    },

    async password(username, password) {
      if (!grants.has("password"))
        throw new AuthError("The password grant is not enabled (AUTH_GRANTS)")
      return tokenRequest(
        need(await endpoints(), "token"),
        {
          grant_type: "password",
          username,
          password,
          scope: config.AUTH_SCOPE,
          ...client(),
        },
        timeout
      )
    },

    async clientCredentials() {
      if (!grants.has("client_credentials") || !config.AUTH_CLIENT_SECRET)
        throw new AuthError(
          "Client credentials need AUTH_GRANTS=client_credentials and AUTH_CLIENT_SECRET"
        )
      return tokenRequest(
        need(await endpoints(), "token"),
        { grant_type: "client_credentials", ...client() },
        timeout
      )
    },

    async deviceStart(): Promise<DeviceCodeStart> {
      if (!grants.has("device"))
        throw new AuthError("The device grant is not enabled (AUTH_GRANTS)")
      const res = await idpFetch(
        need(await endpoints(), "deviceAuthorization"),
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            ...client(),
            scope: config.AUTH_SCOPE,
          }).toString(),
        },
        timeout
      )
      const data = (await res.json().catch(() => null)) as Record<
        string,
        unknown
      > | null
      if (
        !res.ok ||
        typeof data?.device_code !== "string" ||
        typeof data.user_code !== "string" ||
        typeof data.verification_uri !== "string"
      )
        throw new AuthError(`Device authorization failed (${res.status})`)
      return {
        deviceCode: data.device_code,
        userCode: data.user_code,
        verificationUri: data.verification_uri,
        verificationUriComplete:
          typeof data.verification_uri_complete === "string"
            ? data.verification_uri_complete
            : undefined,
        expiresIn: typeof data.expires_in === "number" ? data.expires_in : 600,
        interval: typeof data.interval === "number" ? data.interval : 5,
      }
    },

    async devicePoll(deviceCode) {
      const found = await endpoints()
      const res = await idpFetch(
        need(found, "token"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
          },
          body: new URLSearchParams({
            grant_type: "urn:ietf:params:oauth:grant-type:device_code",
            device_code: deviceCode,
            ...client(),
          }).toString(),
        },
        timeout
      )
      const data = await res.json().catch(() => null)
      if (res.ok) return parseTokens(data)
      const code = (data as { error?: unknown } | null)?.error
      if (code === "authorization_pending") return "pending"
      if (code === "slow_down") return "slow_down"
      throw new AuthError(
        `Device sign-in failed (${String(code ?? res.status)})`,
        {
          expected: true,
          status: res.status,
        }
      )
    },
  }
}
