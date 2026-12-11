import { z } from "zod"

import { commonAuthEnv } from "../../provider"

/** Variables of `jwt`: a backend that issues its own JWTs (FastAPI style). */
export const jwtSchema = z
  .object({
    ...commonAuthEnv,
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
  .refine((value) => value.AUTH_JWT_SECRET || value.AUTH_JWKS_URL, {
    message: "AUTH_PROVIDER=jwt needs AUTH_JWT_SECRET or AUTH_JWKS_URL",
    path: ["AUTH_JWT_SECRET"],
  })

export type JwtConfig = z.output<typeof jwtSchema>
