import { z } from "zod"

export const PasswordSignInSchema = z.object({
  username: z.string().trim().min(1).max(200),
  password: z.string().min(1).max(500),
})
