import type { NextRequest } from "next/server"
import { z } from "zod"

import type { Engine } from "./engine"
import type { AuthOptions, AuthProvider, ProxyAuthResult } from "./types"

/**
 * What a provider hands the core once its variables are validated.
 * - `engine`: a token-based identity provider (OIDC, Keycloak, a JWT backend). The core owns the cookies, the
 *   session refresh in `proxy.ts` and the `AuthProvider` contract; the provider only talks to its server.
 * - `custom`: a provider that keeps its own session (Better Auth, Auth.js, Clerk, Supabase). It implements the
 *   `AuthProvider` contract and the proxy step itself.
 */
export type AuthBackend =
  | { engine: Engine }
  | {
      custom: {
        id: string
        getProvider(options: AuthOptions): Promise<AuthProvider>
        updateSession(
          request: NextRequest,
          options: AuthOptions
        ): Promise<ProxyAuthResult>
      }
    }

/** A provider as the registry holds it: an id (the value of `AUTH_PROVIDER`) and a way to build it from the environment. */
export type AuthProviderDefinition = {
  id: string
  resolve(env: Record<string, string | undefined>): AuthBackend
}

/**
 * Declares a provider. Its `schema` validates only the variables it owns, so a provider added later never touches
 * the core or another provider.
 */
export function defineAuthProvider<S extends z.ZodType>(definition: {
  id: string
  schema: S
  create(config: z.output<S>): AuthBackend
}): AuthProviderDefinition {
  return {
    id: definition.id,
    // A variable that is set but empty (`AUTH_CLIENT_SECRET=` in a .env) means "unset".
    resolve: (env) =>
      definition.create(
        definition.schema.parse(
          Object.fromEntries(Object.entries(env).filter(([, v]) => v !== ""))
        )
      ),
  }
}

export type ResolvedAuth = { id: string; backend: AuthBackend }

const isBuild = (env: Record<string, string | undefined>) =>
  env.NEXT_PHASE === "phase-production-build" ||
  env.SKIP_ENV_VALIDATION === "true" ||
  env.SKIP_ENV_VALIDATION === "1"

/** A build does not contact the provider, so a missing variable must not fail it; using the provider still does. */
function unavailable(id: string, reason: unknown): AuthBackend {
  const fail = () => {
    throw new Error(`Auth provider "${id}" is not configured`, {
      cause: reason,
    })
  }
  return {
    custom: {
      id,
      getProvider: async () => fail(),
      updateSession: async () => fail(),
    },
  }
}

/**
 * Picks the provider named by `AUTH_PROVIDER` from the ones the app registered (config/auth.ts).
 * Unknown name or invalid variables throw at startup, with the registered ids in the message.
 */
export function resolveAuth(
  providers: readonly AuthProviderDefinition[],
  env: Record<string, string | undefined> = process.env
): ResolvedAuth {
  const ids = providers.map((provider) => provider.id)
  const id = env.AUTH_PROVIDER
  const definition = providers.find((provider) => provider.id === id)
  if (!definition) {
    if (isBuild(env))
      return {
        id: id ?? "none",
        backend: unavailable(id ?? "none", "unknown AUTH_PROVIDER"),
      }
    throw new Error(
      `AUTH_PROVIDER must be one of: ${ids.join(", ")} (got ${id ? `"${id}"` : "nothing"})`
    )
  }
  try {
    return { id: definition.id, backend: definition.resolve(env) }
  } catch (error) {
    if (isBuild(env))
      return { id: definition.id, backend: unavailable(definition.id, error) }
    throw error
  }
}

/** Variables every token-based provider shares. Spread it into the provider's own schema. */
export const commonAuthEnv = {
  /** Dot path of the roles claim in the access token. */
  AUTH_ROLES_CLAIM: z.string().min(1).optional(),
  /** Every call to the identity provider gives up after this long. */
  AUTH_TIMEOUT_MS: z.coerce.number().int().min(500).max(60_000).default(10_000),
}
