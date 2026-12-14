import "server-only"

import { getLocale } from "next-intl/server"
import { io } from "next/cache"
import { headers } from "next/headers"
// oxlint-disable-next-line no-restricted-imports -- redirects to getPathname({ locale }) or /auth/expired (outside [locale]) (docs/06-internationalization.md)
import { redirect } from "next/navigation"

import { SIGN_IN_PATH } from "@/config/routes"
import { getPathname } from "@/i18n/navigation"

import { getAuthProvider } from "./auth"
import { sessionExpiredPath } from "./dal"
import { env } from "./env"
import { ApiError } from "./errors"
import { apiUrl } from "./url"

const DEFAULT_TIMEOUT_MS = 10_000

type ApiFetchOptions = Omit<RequestInit, "headers"> & {
  /** Bearer token; obtain it from the DAL and pass it in. */
  token?: string
  headers?: Record<string, string>
  /**
   * What a rejected token (backend 401) does. `redirect` ends the session and leaves for sign-in (pages and
   * Server Actions); `throw` throws `ApiError(401)` (Route Handlers under `/api`, which answer in JSON).
   */
  onUnauthorized?: "redirect" | "throw"
  /** The request gives up after this long. */
  timeoutMs?: number
}

/**
 * Thin fetch wrapper for the backend. Resolves with the parsed JSON (parse it with a Zod schema) or throws
 * `ApiError`; it never returns fallback data for failures.
 * Only feature `server.ts` files may import this module.
 */
export async function apiFetch(
  path: string,
  options: ApiFetchOptions = {}
): Promise<unknown> {
  const res = await apiResponse(path, {
    ...options,
    headers: { Accept: "application/json", ...options.headers },
  })
  const text = res.status === 204 ? "" : await res.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch (error) {
    console.error("[api] invalid JSON from", path, error)
    throw new ApiError(502, "Invalid response from the backend")
  }
}

/**
 * The backend's response as it comes (a stream, a file), for a Route Handler to pass on; a failure
 * throws `ApiError` as `apiFetch` does.
 */
export async function apiResponse(
  path: string,
  {
    token,
    headers: extraHeaders,
    onUnauthorized = "redirect",
    timeoutMs = DEFAULT_TIMEOUT_MS,
    ...init
  }: ApiFetchOptions = {}
): Promise<Response> {
  // fetch reads the clock: run it at request time, never while prerendering. Resolves at once inside cache scopes.
  await io()
  const url = apiUrl(env.API_BASE_URL, path)
  let res: Response
  try {
    res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      ...init,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
    })
  } catch (error) {
    // The internal address stays in the server log; the browser gets a generic message.
    console.error(`[api] backend unreachable (${url.origin}):`, error)
    throw new ApiError(503, "Backend service unavailable", error)
  }

  if (!res.ok) {
    // A token the session still holds was rejected: end the session.
    if (res.status === 401 && token && onUnauthorized === "redirect")
      await endRejectedSession()
    const body: unknown = await res.json().catch(() => undefined)
    const detail =
      body &&
      typeof body === "object" &&
      "detail" in body &&
      typeof body.detail === "string"
        ? body.detail
        : undefined
    throw new ApiError(
      res.status,
      detail ?? `Request failed with status ${res.status}`,
      body
    )
  }

  return res
}

/**
 * Renders cannot write cookies, so they go through the route that clears the session.
 * A Server Action can only soft-navigate to a page (redirecting it to that route leaves the
 * client stuck on the old UI), so it signs out itself and goes straight to sign-in.
 */
export async function endRejectedSession(): Promise<never> {
  if ((await headers()).has("next-action")) {
    try {
      await (await getAuthProvider()).signOut()
    } catch {
      // Still leave: the proxy cannot refresh a rejected session either.
    }
    redirect(getPathname({ href: SIGN_IN_PATH, locale: await getLocale() }))
  }
  redirect(await sessionExpiredPath())
}
