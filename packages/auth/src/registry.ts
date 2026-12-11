import { authConfig, type AuthConfig, type AuthProviderId } from "./config"
import type { Engine } from "./engine"
import { createJwtEngine } from "./providers/jwt"
import { createOidcEngine } from "./providers/oidc"

/**
 * The providers, keyed by `AUTH_PROVIDER`. Adding one: write an `Engine` (engine.ts), add its variables to
 * `authSchema` (config.ts) and one line here. Apps never import a provider.
 */
const factories: {
  [K in AuthProviderId]: (
    config: Extract<AuthConfig, { AUTH_PROVIDER: K }>
  ) => Engine
} = {
  oidc: (config) => createOidcEngine(config, "oidc"),
  keycloak: (config) => createOidcEngine(config, "keycloak"),
  jwt: createJwtEngine,
}

export function createEngine(config: AuthConfig): Engine {
  const factory = factories[config.AUTH_PROVIDER] as (
    config: AuthConfig
  ) => Engine
  return factory(config)
}

let engine: Engine | undefined
/** The engine of this deployment (`AUTH_PROVIDER`), built once per process. */
export function getEngine(): Engine {
  return (engine ??= createEngine(authConfig))
}
