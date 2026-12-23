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
  /** Gives up after this long: `apiFetch` on the whole request, `apiResponse` on the wait for a response. */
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
  const { res, stopTimeout } = await send(path, {
    ...options,
    headers: { Accept: "application/json", ...options.headers },
  })
  let text: string
  try {
    text = await res.text()
  } catch (error) {
    throw unavailable(error, options.signal)
  } finally {
    stopTimeout()
  }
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
 * throws `ApiError` as `apiFetch` does. The body has no time limit: pass `signal` to cancel it.
 */
export async function apiResponse(
  path: string,
  options?: ApiFetchOptions
): Promise<Response> {
  const { res, stopTimeout } = await send(path, options)
  stopTimeout()
  return res
}

function unavailable(error: unknown, signal?: AbortSignal | null) {
  // The internal address stays in the server log; the browser gets a generic message.
  // A cancel by the caller (a closed tab) is not an outage.
  if (!signal?.aborted)
    console.error(
      `[api] backend unreachable (${new URL(env.API_BASE_URL).origin}):`,
      error
    )
  return new ApiError(503, "Backend service unavailable", error)
}

async function send(
  path: string,
  {
    token,
    headers: extraHeaders,
    onUnauthorized = "redirect",
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal,
    ...init
  }: ApiFetchOptions = {}
): Promise<{ res: Response; stopTimeout: () => void }> {
  // fetch reads the clock: run it at request time, never while prerendering. Resolves at once inside cache scopes.
  await io()
  const url = apiUrl(env.API_BASE_URL, path)
  const timeout = new AbortController()
  // On a failure it keeps running, so it also ends an error body that stalls.
  const timer = setTimeout(
    () => timeout.abort(new DOMException("Timed out", "TimeoutError")),
    timeoutMs
  )
  let res: Response
  try {
    res = await fetch(url, {
      ...init,
      signal: signal
        ? AbortSignal.any([signal, timeout.signal])
        : timeout.signal,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
    })
  } catch (error) {
    throw unavailable(error, signal)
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

  return { res, stopTimeout: () => clearTimeout(timer) }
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
