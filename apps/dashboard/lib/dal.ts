import "server-only"

import { cache } from "react"
import { cacheLife, cacheTag } from "next/cache"
import { getLocale } from "next-intl/server"
// oxlint-disable-next-line no-restricted-imports -- redirects to /auth/expired, a route handler outside [locale] (docs/internationalization.md)
import { forbidden, redirect } from "next/navigation"

import type { Permission } from "@/config/permissions"
import { can } from "@/config/permissions"
import { SESSION_EXPIRED_PATH } from "@/config/routes"

import { getAuthProvider } from "./auth"
import type { Session } from "./auth"
import { jsonError } from "./respond"

export type { Session }

export const SESSION_TAG = "session"

/**
 * Data Access Layer entry point. `"use cache: private"` (not React `cache`, which each cache scope
 * isolates) so every query's private scope joins one session read per request.
 * Never stored on the server across production requests.
 */
export async function getSession(): Promise<Session | null> {
  "use cache: private"
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 })
  cacheTag(SESSION_TAG)
  const provider = await getAuthProvider()
  return provider.getSession()
}

/** The route that clears the session, told the page's language (it has no `[locale]`). */
export async function sessionExpiredPath() {
  return `${SESSION_EXPIRED_PATH}?locale=${await getLocale()}`
}

/** Call close to the data (queries, actions), not in layouts. */
export const verifySession = cache(async (): Promise<Session> => {
  const session = await getSession()
  if (!session) redirect(await sessionExpiredPath())
  return session
})

/**
 * The signed-in session when its roles grant `permission`, else the nearest forbidden.tsx (403).
 * Call in the query or action that reads or writes, not in a layout.
 */
export const requirePermission = cache(
  async (permission: Permission): Promise<Session> => {
    const session = await verifySession()
    if (!can(session.roles, permission)) forbidden()
    return session
  }
)

/**
 * `requirePermission` for Route Handlers under `/api`: a `fetch()` cannot follow a redirect to a page, so a
 * missing session is 401 JSON and a missing permission 403 JSON (`{ code, detail }`).
 * The handler returns the `Response` as is: `if (auth instanceof Response) return auth`.
 */
export async function requireApiPermission(
  permission: Permission
): Promise<Session | Response> {
  const session = await getSession()
  if (!session) return jsonError(401, "unauthorized", "Session expired")
  if (!can(session.roles, permission))
    return jsonError(403, "forbidden", "Forbidden")
  return session
}

/**
 * For sensitive actions (change password, delete account, payments): also confirms with
 * the identity system that the session was not revoked. Costs a network round trip.
 * Call it from a Server Action or Route Handler: some providers rotate the session cookies here.
 */
export const verifySessionFresh = cache(async (): Promise<Session> => {
  const provider = await getAuthProvider()
  const session = await provider.verifySessionFresh()
  if (!session) redirect(await sessionExpiredPath())
  return session
})
