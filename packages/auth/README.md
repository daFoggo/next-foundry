# @workspace/auth

The dashboard uses this package to verify sessions and check role permissions. [Dashboard configuration](../../apps/dashboard/config/auth.ts) registers the providers and sets the cookie name. `AUTH_PROVIDER` selects one provider at startup.

Import the public module that matches your task.

| Import                           | Purpose                                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `@workspace/auth/provider`       | Register definitions with `resolveAuth` or create one with `defineAuthProvider` and `commonAuthEnv`. |
| `@workspace/auth/providers/oidc` | Register `oidc` or `keycloak` for OpenID Connect.                                                    |
| `@workspace/auth/providers/jwt`  | Register `jwt` for a backend that issues JSON Web Tokens.                                            |
| `@workspace/auth/server`         | Call `getAuthProvider(auth, options)` on the server.                                                 |
| `@workspace/auth/proxy`          | Refresh tokens with `updateSession` and preserve cookies with `redirectWithSession`.                 |
| `@workspace/auth/permissions`    | Map roles to permissions with `definePermissions`.                                                   |
| `@workspace/auth/errors`         | Classify `AuthError` and `TokenError` with `isExpectedAuthError` and `isRejectedGrant`.              |
| `@workspace/auth/types`          | Import `Session`, `AuthProvider`, `AuthOptions`, and `AuthCapabilities`.                             |

For dashboard features, use the [session checks](../../docs/07-authentication.md#4-session-checks) in `apps/dashboard/lib/dal.ts`. For integration work, [configure an existing provider](../../docs/08-auth-providers.md) or [add a provider](../../docs/09-add-an-auth-provider.md).

Run the package tests from the repository root.

```sh
pnpm turbo run test --filter=@workspace/auth
```
