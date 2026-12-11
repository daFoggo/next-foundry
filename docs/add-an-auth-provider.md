---
title: Add an auth provider
description: Register an existing provider or write a new one behind the provider seam.
group: guides
---

# Add an auth provider

The dashboard selects one registered provider at startup through `AUTH_PROVIDER`. The auth core in `@workspace/auth` never imports a provider, so an app bundles only the providers it registers. The variables and rules of each provider are in [auth providers](auth-providers.md).

## Use a provider that exists

1. Register the providers the app needs in `apps/dashboard/config/auth.ts`:

   ```ts
   import { resolveAuth } from "@workspace/auth/provider"
   import { keycloak, oidc } from "@workspace/auth/providers/oidc"
   import { jwt } from "@workspace/auth/providers/jwt"

   export const auth = resolveAuth([keycloak, oidc, jwt])
   ```

2. Set `AUTH_PROVIDER` to `oidc`, `keycloak` or `jwt`.
3. Supply that provider's variables. Each provider validates its own variables at startup.

## Write a new provider

1. Create `packages/auth/src/providers/<id>/`. Add the Zod schema for the provider's variables.
2. Register the definition with `defineAuthProvider({ id, schema, create })`. Use relative imports inside the package.
3. For a token backend, return an engine from `create`. The engine handles provider calls and access-token verification. The core manages the session cookies and the refresh in `proxy.ts`.
4. For a service that owns its session, such as Better Auth, Auth.js, or Clerk, return the `custom` branch of `AuthBackend`. Implement `custom.getProvider(options)` to supply the `AuthProvider` contract and `custom.updateSession(request, options)` to handle the proxy step.
5. Export the definition from `src/providers/<id>/provider.ts`. The `./providers/*` entry in `packages/auth/package.json` exposes it as `@workspace/auth/providers/<id>`.
6. Import it in `config/auth.ts` and add it to the list passed to `resolveAuth`.

A provider can move to a separate package later with the same registration contract.

## Check

Test valid and missing configuration, session verification, and the sign-in and sign-out flows. Test refresh if the provider supports it. Then run `pnpm check`.
