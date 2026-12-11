import { defineAuthProvider } from "../../provider"
import { oidcSchema } from "./config"
import { createOidcEngine } from "./engine"

/** Any OpenID Connect provider; endpoints come from its discovery document. Access tokens must be JWTs. */
export const oidc = defineAuthProvider({
  id: "oidc",
  schema: oidcSchema,
  create: (config) => ({ engine: createOidcEngine(config, "oidc") }),
})

/** Keycloak: OIDC plus identity provider hints, account actions, and realm and client roles. */
export const keycloak = defineAuthProvider({
  id: "keycloak",
  schema: oidcSchema,
  create: (config) => ({ engine: createOidcEngine(config, "keycloak") }),
})
