/** One cookie per token keeps each well below the 4096-byte browser limit. */
export type CookieNames = {
  access: string
  refresh: string
  id: string
  pkce: string
}

export type PkcePayload = {
  state: string
  codeVerifier: string
  redirectUri: string
}

export function getCookieNames(baseName: string): CookieNames {
  return {
    access: `${baseName}.access`,
    refresh: `${baseName}.refresh`,
    id: `${baseName}.id`,
    pkce: `${baseName}.pkce`,
  }
}

/** The PKCE cookie of one sign-in attempt; the `state` in the name lets two tabs sign in at once. */
export function pkceCookieName(names: CookieNames, state: string): string {
  return `${names.pkce}.${state}`
}

/** A `state` becomes part of a cookie name: keep it to cookie-safe characters. */
export const STATE_PATTERN = /^[\w-]{1,64}$/

export function parsePkceCookie(raw: string | undefined): PkcePayload | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as Partial<PkcePayload>
    if (
      typeof data.state === "string" &&
      typeof data.codeVerifier === "string" &&
      typeof data.redirectUri === "string"
    )
      return {
        state: data.state,
        codeVerifier: data.codeVerifier,
        redirectUri: data.redirectUri,
      }
    return null
  } catch {
    return null
  }
}

export function tokenCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/" as const,
    maxAge: maxAgeSeconds,
  }
}

/** Seconds the refresh and ID cookies live when the provider does not say. */
export const DEFAULT_REFRESH_MAX_AGE = 30 * 24 * 3600
export const DEFAULT_ACCESS_MAX_AGE = 300
