import { jwtVerify } from "jose"

import type { VerifiedClaims } from "./types"

export type VerifyKey = Parameters<typeof jwtVerify>[1]

export type VerifyOptions = {
  key: VerifyKey
  algorithms?: string[]
  issuer?: string
  audience?: string
  /** The client the token must have been issued to (`azp`): a token without it is not proof it was issued to this app. */
  authorizedParty?: string
  /** Keycloak access tokens carry `typ: Bearer`; a refresh or ID token must not pass as one. */
  requireBearerType?: boolean
  roles: (payload: Record<string, unknown>) => string[]
}

/** Follows a dot path (`realm_access.roles`) through a decoded token. */
export function getPath(source: unknown, path: string): unknown {
  let current: unknown = source
  for (const key of path.split(".")) {
    if (typeof current !== "object" || current === null) return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current
}

/** Roles as a list from the claim's usual shapes: an array of strings, or one space-separated string (OAuth `scope`). */
export function toRoles(value: unknown): string[] {
  if (Array.isArray(value))
    return value.filter((item): item is string => typeof item === "string")
  if (typeof value === "string") return value.split(/\s+/).filter(Boolean)
  return []
}

/** Verifies an access token locally; null for anything that is not valid, never throws. */
export async function verifyAccessToken(
  token: string,
  options: VerifyOptions
): Promise<VerifiedClaims | null> {
  try {
    const { payload } = await jwtVerify(token, options.key, {
      algorithms: options.algorithms,
      issuer: options.issuer,
      audience: options.audience,
      // A token that never expires must not be accepted.
      requiredClaims: ["exp"],
    })
    if (!payload.sub) return null
    if (options.requireBearerType && payload.typ && payload.typ !== "Bearer")
      return null
    if (options.authorizedParty && payload.azp !== options.authorizedParty)
      return null

    const record = payload as Record<string, unknown>
    const picture =
      typeof payload.picture === "string" ? URL.parse(payload.picture) : null
    const name =
      (typeof payload.name === "string" && payload.name) ||
      (typeof payload.preferred_username === "string" &&
        payload.preferred_username) ||
      null
    return {
      userId: payload.sub,
      name,
      email: typeof payload.email === "string" ? payload.email : null,
      picture:
        picture?.protocol === "https:" && !picture.username && !picture.password
          ? picture.href
          : undefined,
      roles: options.roles(record),
      // requiredClaims above guarantees it
      exp: payload.exp as number,
    }
  } catch {
    return null
  }
}
