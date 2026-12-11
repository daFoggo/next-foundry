import { z } from "zod"

/**
 * Auth environment (docs/auth-providers.md). `AUTH_PROVIDER` picks an entry of the registry (registry.ts):
 * - `oidc`: any OpenID Connect provider, endpoints from its discovery document.
 * - `keycloak`: OIDC plus Keycloak's extras (identity provider hint, account actions, realm and client roles).
 * - `jwt`: a backend that issues its own JWTs (FastAPI style): login endpoint, refresh endpoint, shared secret or JWKS.
 * Not `server-only` so `proxy.ts` can read it; client components must not import it (ESLint rule).
 */
const common = {
  /** Dot path of the roles claim in the access token. Default: `roles` (`realm_access.roles` for Keycloak). */
  AUTH_ROLES_CLAIM: z.string().min(1).optional(),
  /** Every call to the identity provider gives up after this long. */
  AUTH_TIMEOUT_MS: z.coerce.number().int().min(500).max(60_000).default(10_000),
}

const grants = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  )
  .pipe(z.array(z.enum(["password", "device", "client_credentials"])))

const oidcShape = {
  ...common,
  AUTH_ISSUER: z.url(),
  AUTH_CLIENT_ID: z.string().min(1),
  /** Absent for a public client (PKCE only). */
  AUTH_CLIENT_SECRET: z.string().min(1).optional(),
  AUTH_SCOPE: z.string().min(1).default("openid profile email"),
  /** Expected `aud` of the access token, when the provider sets one. */
  AUTH_AUDIENCE: z.string().min(1).optional(),
  /** Extra grants to enable besides the redirect flow: `password`, `device`, `client_credentials` (comma list). */
  AUTH_GRANTS: grants,
}

const jwtObject = z.object({
  ...common,
  AUTH_PROVIDER: z.literal("jwt"),
  /** Shared secret for HS256/384/512 tokens. Either this or `AUTH_JWKS_URL`. */
  AUTH_JWT_SECRET: z.string().min(16).optional(),
  AUTH_JWKS_URL: z.url().optional(),
  AUTH_JWT_ISSUER: z.string().min(1).optional(),
  AUTH_JWT_AUDIENCE: z.string().min(1).optional(),
  /** Receives the username and password, answers with the tokens. */
  AUTH_JWT_LOGIN_URL: z.url(),
  /** `form` is FastAPI's OAuth2PasswordRequestForm; `json` posts `{ username, password }`. */
  AUTH_JWT_LOGIN_FORMAT: z.enum(["form", "json"]).default("form"),
  AUTH_JWT_REFRESH_URL: z.url().optional(),
  AUTH_JWT_LOGOUT_URL: z.url().optional(),
})

export const authSchema = z.discriminatedUnion("AUTH_PROVIDER", [
  z.object({ ...oidcShape, AUTH_PROVIDER: z.literal("oidc") }),
  z.object({ ...oidcShape, AUTH_PROVIDER: z.literal("keycloak") }),
  jwtObject.refine((value) => value.AUTH_JWT_SECRET || value.AUTH_JWKS_URL, {
    message: "AUTH_PROVIDER=jwt needs AUTH_JWT_SECRET or AUTH_JWKS_URL",
    path: ["AUTH_JWT_SECRET"],
  }),
])

export type AuthConfig = z.infer<typeof authSchema>
export type AuthProviderId = AuthConfig["AUTH_PROVIDER"]

/** What `next build` sees when the real values are not there yet (SKIP_ENV_VALIDATION): nothing contacts the provider while building. */
const BUILD_PLACEHOLDER = {
  AUTH_PROVIDER: "oidc",
  AUTH_ISSUER: "http://localhost:8080/placeholder",
  AUTH_CLIENT_ID: "build",
}

export function parseAuthConfig(
  env: Record<string, string | undefined> = process.env
): AuthConfig {
  const skip =
    env.NEXT_PHASE === "phase-production-build" ||
    env.SKIP_ENV_VALIDATION === "true" ||
    env.SKIP_ENV_VALIDATION === "1"
  const parsed = authSchema.safeParse(env)
  if (parsed.success) return parsed.data
  if (skip)
    return authSchema.parse({ ...BUILD_PLACEHOLDER, ...stripEmpty(env) })
  throw parsed.error
}

function stripEmpty(env: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(env).filter(([, v]) => v))
}

export const authConfig: AuthConfig = parseAuthConfig()
