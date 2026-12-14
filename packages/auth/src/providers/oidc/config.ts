import { z } from "zod"

import { commonAuthEnv } from "../../provider"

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

/** Variables of `oidc` and `keycloak` (docs/08-auth-providers.md). */
export const oidcSchema = z.object({
  ...commonAuthEnv,
  /** The issuer URL; for Keycloak the realm URL. */
  AUTH_ISSUER: z.url(),
  AUTH_CLIENT_ID: z.string().min(1),
  /** Absent for a public client (PKCE only). */
  AUTH_CLIENT_SECRET: z.string().min(1).optional(),
  AUTH_SCOPE: z.string().min(1).default("openid profile email"),
  /** Expected `aud` of the access token, when the provider sets one. */
  AUTH_AUDIENCE: z.string().min(1).optional(),
  /** Extra grants besides the redirect flow: `password`, `device`, `client_credentials` (comma list). */
  AUTH_GRANTS: grants,
})

export type OidcConfig = z.output<typeof oidcSchema>
