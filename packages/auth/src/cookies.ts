/** One cookie per token. A token too long for one cookie (4096 bytes with name and attributes) is split, see below. */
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

/** Characters of a token per cookie: leaves room for the name and attributes under the 4096-byte limit. */
export const CHUNK_SIZE = 3600

/** Cookies of one token that exist in `names`: the whole one or its numbered chunks, nothing else. */
export function removeTokenCookies(names: string[], name: string): string[] {
  const chunk = new RegExp(
    `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.\\d+$`
  )
  return names.filter((n) => n === name || chunk.test(n))
}

/** What to write for a token: one cookie, or numbered chunks, plus the old cookies of it that must go. */
export function planTokenCookies(
  existing: string[],
  name: string,
  value: string
): { set: { name: string; value: string }[]; remove: string[] } {
  const set =
    value.length <= CHUNK_SIZE
      ? [{ name, value }]
      : Array.from(
          { length: Math.ceil(value.length / CHUNK_SIZE) },
          (_, i) => ({
            name: `${name}.${i}`,
            value: value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
          })
        )
  const keep = new Set(set.map((c) => c.name))
  return {
    set,
    remove: removeTokenCookies(existing, name).filter((n) => !keep.has(n)),
  }
}

/** The token from its one cookie or from its chunks `name.0`, `name.1`, ... (a gap means no token). */
export function readTokenCookie(
  jar: { get(name: string): { value: string } | undefined },
  name: string
): string | undefined {
  const whole = jar.get(name)?.value
  if (whole) return whole
  const parts: string[] = []
  for (let i = 0; ; i++) {
    const part = jar.get(`${name}.${i}`)?.value
    if (!part) break
    parts.push(part)
  }
  return parts.length ? parts.join("") : undefined
}

type CookieTarget = {
  set(
    name: string,
    value: string,
    options: ReturnType<typeof tokenCookieOptions>
  ): unknown
  delete(name: string): unknown
}

/** Writes a token (whole or in chunks) and removes what an earlier, differently sized write left behind. */
export function writeTokenCookie(
  target: CookieTarget,
  existing: string[],
  name: string,
  value: string,
  maxAgeSeconds: number
) {
  const plan = planTokenCookies(existing, name, value)
  for (const stale of plan.remove) target.delete(stale)
  for (const cookie of plan.set)
    target.set(cookie.name, cookie.value, tokenCookieOptions(maxAgeSeconds))
}

/** Removes a token's cookies: the whole one always (so the browser drops it) and any chunks that exist. */
export function deleteTokenCookie(
  target: Pick<CookieTarget, "delete">,
  existing: string[],
  name: string
) {
  for (const cookie of new Set([name, ...removeTokenCookies(existing, name)]))
    target.delete(cookie)
}
