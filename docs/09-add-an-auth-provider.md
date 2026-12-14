---
title: Add an auth provider
description: Select a built-in provider or register a new backend in the dashboard.
---

# Add an auth provider

## Use a provider that exists

The dashboard already registers `keycloak`, `oidc`, and `jwt` in [config/auth.ts](../apps/dashboard/config/auth.ts). You can switch between them without changing code.

1. For local development, copy `apps/dashboard/.env.example` to `apps/dashboard/.env.local` if that file does not exist. For containers, follow [deployment](13-deployment.md#5-switch-the-auth-provider).
2. Set `AUTH_PROVIDER` and the [variables for your provider](08-auth-providers.md#environment). Keep `API_BASE_URL` pointed at a backend that accepts the provider's tokens.
3. Restart the dashboard. If the provider name is unknown, `resolveAuth` reports the registered names. If required settings are missing, the selected provider fails validation.

> The sign-in page has no form. Changing providers changes the available server methods only.

## Write a new provider

1. Create `packages/auth/src/providers/<id>/`. Replace `<id>` with the value you want to use for `AUTH_PROVIDER`.
2. Define the provider's Zod schema in `config.ts`. For token providers, include `...commonAuthEnv` from `../../provider`.
3. Choose the [AuthBackend](../packages/auth/src/provider.ts) implementation that matches who manages the session.

   | Session owner           | Return value from `create(config)` | Implementation                                                                                                                                                                              |
   | ----------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | The shared auth package | `{ engine }`                       | Implement [Engine](../packages/auth/src/engine.ts) in `engine.ts`. Supply `id`, `capabilities`, `verify`, `refresh`, `logout`, and the methods for each advertised capability.              |
   | An external service     | `{ custom }`                       | Supply `id`, `getProvider(options)`, and `updateSession(request, options)`. Return the [AuthProvider and ProxyAuthResult types](../packages/auth/src/types.ts) from the respective methods. |

4. Export the definition from `provider.ts` with `defineAuthProvider({ id, schema, create })`. Follow the [JWT definition](../packages/auth/src/providers/jwt/provider.ts). Use relative imports inside the package.
5. Import the definition from `@workspace/auth/providers/<id>` in `apps/dashboard/config/auth.ts`. The package already exports `./providers/*`. Add the definition to the array passed to `resolveAuth`.
6. Add the provider's settings to `apps/dashboard/.env.example` and [auth providers](08-auth-providers.md). Use placeholders for secrets. Set the new provider in your runtime environment and restart the dashboard.

## Check

Add tests next to the provider for valid settings, missing settings, invalid tokens, sign-in, and sign-out. If the provider can refresh tokens, cover both rejected grants and temporary outages.

Run these commands from the repository root.

```sh
pnpm turbo run test --filter=@workspace/auth --filter=dashboard
pnpm check
pnpm build
```

Verify that a signed-out request to `/api/invoices` returns JSON with status `401`. A successful build alone cannot confirm provider configuration because builds allow missing credentials.
