import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import {
  DEFAULT_ACCESS_MAX_AGE,
  DEFAULT_REFRESH_MAX_AGE,
  deleteTokenCookie,
  getCookieNames,
  planTokenCookies,
  readTokenCookie,
  writeTokenCookie,
} from "./cookies"
import type { Engine } from "./engine"
import { isRejectedGrant } from "./errors"
import type { ResolvedAuth } from "./provider"
import type { AuthOptions, ProxyAuthResult } from "./types"

const CACHE_HEADERS = ["cache-control", "expires", "pragma"]

/**
 * A redirect built from scratch would drop the refreshed session cookies (single-use refresh tokens would be lost)
 * and the cache headers that stop a CDN from caching a `Set-Cookie`.
 */
export function redirectWithSession(url: URL, session: NextResponse) {
  const redirect = NextResponse.redirect(url)
  for (const cookie of session.cookies.getAll()) redirect.cookies.set(cookie)
  for (const name of CACHE_HEADERS) {
    const value = session.headers.get(name)
    if (value) redirect.headers.set(name, value)
  }
  const timing = session.headers.get("server-timing")
  if (timing) redirect.headers.set("Server-Timing", timing)
  return redirect
}

/**
 * Entry used by each app's `proxy.ts`: refreshes the session so Server Components see fresh tokens.
 * Not `server-only`: the proxy runs outside the RSC graph.
 */
export function updateSession(
  request: NextRequest,
  options: AuthOptions,
  auth: ResolvedAuth
): Promise<ProxyAuthResult> {
  if ("custom" in auth.backend)
    return auth.backend.custom.updateSession(request, options)
  return refreshWithEngine(request, options, auth.backend.engine)
}

/** The token-based step: verify the access token, refresh it when it is about to expire. Exported for tests. */
export async function refreshWithEngine(
  request: NextRequest,
  options: AuthOptions,
  engine: Engine
): Promise<ProxyAuthResult> {
  let response = NextResponse.next({ request })
  const names = getCookieNames(options.cookieName)

  const accessToken = readTokenCookie(request.cookies, names.access)
  const refreshToken = readTokenCookie(request.cookies, names.refresh)

  if (!accessToken && !refreshToken) return { response, isAuthenticated: false }
  const existing = request.cookies.getAll().map((c) => c.name)

  // 1. The access token is good while it has more than 60 s left.
  const nowSeconds = Math.floor(Date.now() / 1000)
  const current = accessToken ? await engine.verify(accessToken) : null
  if (current && current.exp - nowSeconds > 60)
    return { response, isAuthenticated: true }

  // 2. Missing or expiring: refresh.
  if (!refreshToken) return { response, isAuthenticated: false }

  try {
    const tokens = await engine.refresh(refreshToken)
    const refreshMaxAge = tokens.refresh_expires_in || DEFAULT_REFRESH_MAX_AGE
    const newRefreshToken = tokens.refresh_token || refreshToken

    // Request cookies for the Server Components that render next, response cookies for the browser.
    for (const [name, value] of [
      [names.access, tokens.access_token],
      [names.refresh, newRefreshToken],
      ...(tokens.id_token ? [[names.id, tokens.id_token]] : []),
    ] as const) {
      const plan = planTokenCookies(existing, name, value)
      for (const stale of plan.remove) request.cookies.delete(stale)
      for (const cookie of plan.set)
        request.cookies.set(cookie.name, cookie.value)
    }

    response = NextResponse.next({ request })
    writeTokenCookie(
      response.cookies,
      existing,
      names.access,
      tokens.access_token,
      tokens.expires_in || DEFAULT_ACCESS_MAX_AGE
    )
    writeTokenCookie(
      response.cookies,
      existing,
      names.refresh,
      newRefreshToken,
      refreshMaxAge
    )
    if (tokens.id_token)
      writeTokenCookie(
        response.cookies,
        existing,
        names.id,
        tokens.id_token,
        refreshMaxAge
      )
    response.headers.set("Cache-Control", "private, no-store")

    // Verification also fails when the key set cannot be fetched. The refresh token was already rotated and the
    // new cookies are set above, so keep them: deleting would lose the only valid refresh token.
    const verified = await engine.verify(tokens.access_token)
    return { response, isAuthenticated: verified !== null }
  } catch (error) {
    // An outage (network, 5xx) must not sign everyone out: keep the cookies so the next request retries, and let a
    // token that has not expired yet keep working. Only a refresh the provider rejected for good ends the session
    // (invalid_client, a wrong secret, is a deployment mistake and must not).
    if (!isRejectedGrant(error)) {
      console.error("[auth] token refresh failed:", error)
      return { response, isAuthenticated: current !== null }
    }
    deleteTokenCookie(response.cookies, existing, names.access)
    deleteTokenCookie(response.cookies, existing, names.refresh)
    deleteTokenCookie(response.cookies, existing, names.id)
    return { response, isAuthenticated: false }
  }
}
