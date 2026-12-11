import "server-only"

import { z } from "zod"

/**
 * Validated server-side environment. Server-only: secrets never reach the client.
 * Public (`NEXT_PUBLIC_*`) variables live in `env.public.ts`; the `AUTH_*` variables are validated by the
 * selected provider in `@workspace/auth` (config/auth.ts).
 *
 * Every variable read here must also be declared in `turbo.json` (`build.env`),
 * otherwise Turborepo's strict env mode hides it from the task.
 */
const serverSchema = z.object({
  API_BASE_URL: z.url().default("http://localhost:8000/api/v1"),
})

export type ServerEnv = z.infer<typeof serverSchema>

/** `SKIP_ENV_VALIDATION=1` lets a build run without the variables; a running server never sets it. */
const skipValidation = (raw: Record<string, string | undefined>) =>
  raw.SKIP_ENV_VALIDATION === "1" || raw.SKIP_ENV_VALIDATION === "true"

export function parseServerEnv(
  raw: Record<string, string | undefined> = process.env
): ServerEnv {
  const input = { API_BASE_URL: raw.API_BASE_URL || undefined }
  if (skipValidation(raw)) {
    const parsed = serverSchema.safeParse(input)
    return parsed.success ? parsed.data : serverSchema.parse({})
  }
  return serverSchema.parse(input)
}

export const env = parseServerEnv()
