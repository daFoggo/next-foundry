import { createRemoteJWKSet, decodeJwt } from "jose"

import {
  getPath,
  toRoles,
  verifyAccessToken,
  type VerifyKey,
} from "../../claims"
import type { Engine } from "../../engine"
import { AuthError } from "../../errors"
import { idpFetch, shareRefresh, tokenRequest } from "../../idp"
import type { TokenSet } from "../../types"

import type { JwtConfig } from "./config"

/** A backend that issues its own JWTs (FastAPI style): the app posts the credentials, the backend answers with tokens. */
export function createJwtEngine(config: JwtConfig): Engine {
  const timeout = config.AUTH_TIMEOUT_MS
  const rolesClaim = config.AUTH_ROLES_CLAIM ?? "roles"
  const secret = config.AUTH_JWT_SECRET
    ? new TextEncoder().encode(config.AUTH_JWT_SECRET)
    : undefined
  if (!secret && !config.AUTH_JWKS_URL)
    throw new AuthError("Set AUTH_JWT_SECRET or AUTH_JWKS_URL")
  const key: VerifyKey =
    secret ??
    createRemoteJWKSet(new URL(config.AUTH_JWKS_URL ?? ""), {
      timeoutDuration: timeout,
    })

  /** A backend that omits `expires_in` still tells it in the token's `exp`. */
  const withExpiry = (tokens: TokenSet): TokenSet => {
    if (tokens.expires_in !== 300) return tokens
    try {
      const exp = decodeJwt(tokens.access_token).exp
      if (exp)
        return {
          ...tokens,
          expires_in: Math.max(1, exp - Math.floor(Date.now() / 1000)),
        }
    } catch {
      // not a decodable JWT: keep the default
    }
    return tokens
  }

  return {
    id: "jwt",
    capabilities: {
      redirect: false,
      password: true,
      device: false,
      service: false,
    },

    verify: (accessToken) =>
      verifyAccessToken(accessToken, {
        key,
        algorithms: secret ? ["HS256", "HS384", "HS512"] : undefined,
        issuer: config.AUTH_JWT_ISSUER,
        audience: config.AUTH_JWT_AUDIENCE,
        roles: (payload) => toRoles(getPath(payload, rolesClaim)),
      }),

    async refresh(refreshToken) {
      if (!config.AUTH_JWT_REFRESH_URL)
        throw new AuthError("AUTH_JWT_REFRESH_URL is not set")
      const url = config.AUTH_JWT_REFRESH_URL
      return shareRefresh(refreshToken, async () =>
        withExpiry(
          await tokenRequest(
            url,
            { refresh_token: refreshToken },
            timeout,
            "json"
          )
        )
      )
    },

    async logout(refreshToken) {
      if (!config.AUTH_JWT_LOGOUT_URL) return
      const res = await idpFetch(
        config.AUTH_JWT_LOGOUT_URL,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        },
        timeout
      )
      if (!res.ok)
        console.warn(
          `[auth] logout rejected (${res.status}): the backend session may still be active`
        )
    },

    async password(username, password) {
      return withExpiry(
        await tokenRequest(
          config.AUTH_JWT_LOGIN_URL,
          { username, password },
          timeout,
          config.AUTH_JWT_LOGIN_FORMAT
        )
      )
    },
  }
}
