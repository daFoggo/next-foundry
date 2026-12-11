import { defineAuthProvider } from "../../provider"
import { jwtSchema } from "./config"
import { createJwtEngine } from "./engine"

/** A backend that issues its own JWTs (FastAPI style): login endpoint, refresh endpoint, shared secret or JWKS. */
export const jwt = defineAuthProvider({
  id: "jwt",
  schema: jwtSchema,
  create: (config) => ({ engine: createJwtEngine(config) }),
})
