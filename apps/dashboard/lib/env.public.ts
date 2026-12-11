import { z } from "zod"

/**
 * Browser-safe environment. Each `NEXT_PUBLIC_*` variable must be referenced
 * literally (`process.env.NEXT_PUBLIC_X`) so Next.js can inline it at build time.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
})

type PublicEnv = z.infer<typeof publicSchema>

export function parsePublicEnv(
  raw: Record<string, string | undefined>
): PublicEnv {
  const input = { NEXT_PUBLIC_APP_URL: raw.NEXT_PUBLIC_APP_URL || undefined }
  if (raw.SKIP_ENV_VALIDATION === "1" || raw.SKIP_ENV_VALIDATION === "true") {
    const parsed = publicSchema.safeParse(input)
    return parsed.success ? parsed.data : publicSchema.parse({})
  }
  return publicSchema.parse(input)
}

export const publicEnv = parsePublicEnv({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  SKIP_ENV_VALIDATION: process.env.SKIP_ENV_VALIDATION,
})
