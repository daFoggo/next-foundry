---
paths:
  - "packages/auth/**"
  - "apps/dashboard/proxy.ts"
  - "apps/dashboard/lib/{dal,http,env,auth}.ts"
  - "apps/dashboard/config/auth.ts"
  - "apps/dashboard/app/auth/**"
  - "apps/keycloak-theme/**"
---

# Auth: rules an agent must not miss

Source of truth: docs/authentication.md and docs/auth-providers.md. These paths are lane L (riskyPaths).

- Tokens are refreshed in `proxy.ts` only; the access token is verified locally (JWKS or shared secret), no network call per request.
- A provider is an entry of the registry in `packages/auth/src/registry.ts`, picked by `AUTH_PROVIDER`. Apps never import a provider directly.
- Roles come from the token (`AUTH_ROLES_CLAIM`); permissions are data in `apps/dashboard/config/permissions.ts`. The route, the query and the backend each check again.
- One cookie name per app (`AuthOptions.cookieName`). Only the DAL and `lib/env.ts` read secrets.
- Every call to the identity provider has a timeout; an `AuthError` marks what is safe to show, anything else is rethrown.
- Keycloak pages change only in `apps/keycloak-theme`, then `pnpm --filter keycloak-theme build:jar`.
- Post-logout redirect URIs list every locale's `/sign-in`. A build-time env var also goes in `turbo.json` `build.env`.
