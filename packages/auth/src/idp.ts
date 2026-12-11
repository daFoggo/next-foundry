import { AuthError, TokenError } from "./errors"
import type { TokenSet } from "./types"

/** `fetch` to the identity provider: always with a timeout, and an outage is an `AuthError` that names the host, not the URL. */
export async function idpFetch(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
  } catch (cause) {
    throw new AuthError(
      `Identity provider unreachable (${new URL(url).host})`,
      {
        cause,
      }
    )
  }
}

type TokenBody = Record<string, string>

/** POST to a token endpoint and parse the answer; an HTTP error becomes a `TokenError` with the provider's `error` code. */
export async function tokenRequest(
  url: string,
  body: TokenBody,
  timeoutMs: number,
  format: "form" | "json" = "form"
): Promise<TokenSet> {
  const res = await idpFetch(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type":
          format === "json"
            ? "application/json"
            : "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body:
        format === "json"
          ? JSON.stringify(body)
          : new URLSearchParams(body).toString(),
    },
    timeoutMs
  )
  if (!res.ok) throw await tokenError(res)
  return parseTokens(await res.json().catch(() => null))
}

async function tokenError(res: Response): Promise<TokenError> {
  const text = await res.text().catch(() => "")
  let code: string | undefined
  let description: string | undefined
  try {
    const data = JSON.parse(text) as Record<string, unknown>
    if (typeof data.error === "string") code = data.error
    else if (typeof data.code === "string") code = data.code
    if (typeof data.error_description === "string")
      description = data.error_description
    else if (typeof data.detail === "string") description = data.detail
  } catch {
    // not JSON: the status alone tells
  }
  return new TokenError(
    res.status,
    `Token request failed (${res.status}${code ? ` ${code}` : ""})${description ? `: ${description}` : ""}`,
    code
  )
}

export function parseTokens(data: unknown): TokenSet {
  if (!data || typeof data !== "object")
    throw new AuthError("Token response is not JSON")
  const record = data as Record<string, unknown>
  if (typeof record.access_token !== "string" || !record.access_token)
    throw new AuthError("Token response has no access_token")
  const number = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ? value : undefined
  const text = (value: unknown) =>
    typeof value === "string" && value ? value : undefined
  return {
    access_token: record.access_token,
    refresh_token: text(record.refresh_token),
    id_token: text(record.id_token),
    expires_in: number(record.expires_in) ?? 300,
    refresh_expires_in: number(record.refresh_expires_in),
  }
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
