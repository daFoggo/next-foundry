---
title: Auth providers
description: Choose a dashboard provider and look up its required settings and available methods.
---

# Auth providers

The dashboard reads `AUTH_PROVIDER` at startup. Choose a provider based on how your service issues JSON Web Tokens (JWTs).

| `AUTH_PROVIDER` | Import                           | Use                                                                                                                                |
| --------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `oidc`          | `@workspace/auth/providers/oidc` | OpenID Connect (OIDC) with an authorization code and Proof Key for Code Exchange (PKCE). The issuer must return JWT access tokens. |
| `keycloak`      | `@workspace/auth/providers/oidc` | OpenID Connect with Keycloak-specific options and opt-in grants.                                                                   |
| `jwt`           | `@workspace/auth/providers/jwt`  | A backend that issues JWT access tokens, such as a FastAPI service with a login endpoint.                                          |

## Environment

For local development, start with [the dashboard environment example](../apps/dashboard/.env.example). Put your settings in `apps/dashboard/.env.local`. For Docker Compose, see [deployment](13-deployment.md#2-environment).

`resolveAuth` validates only the selected provider. It treats empty strings as unset. Use these minimum settings.

- For `oidc` or `keycloak`, supply `AUTH_ISSUER` and `AUTH_CLIENT_ID`. Confidential clients also need `AUTH_CLIENT_SECRET`.
- For `jwt`, supply `AUTH_JWT_LOGIN_URL` and either `AUTH_JWT_SECRET` or `AUTH_JWKS_URL`. If you supply both, the shared secret takes precedence.

The provider schemas accept the following settings.

| Variable                             | Used by           | Meaning                                                                                                                                |
| ------------------------------------ | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_ISSUER`                        | OIDC and Keycloak | Issuer URL. For Keycloak, use the realm issuer URL.                                                                                    |
| `AUTH_CLIENT_ID`                     | OIDC and Keycloak | Registered client ID.                                                                                                                  |
| `AUTH_CLIENT_SECRET`                 | OIDC and Keycloak | Client secret for a confidential client.                                                                                               |
| `AUTH_SCOPE`                         | OIDC and Keycloak | Requested scopes. Defaults to `openid profile email`.                                                                                  |
| `AUTH_AUDIENCE`                      | OIDC and Keycloak | Expected access-token audience when configured.                                                                                        |
| `AUTH_GRANTS`                        | OIDC and Keycloak | Comma-separated opt-in grants. Values are `password`, `device`, and `client_credentials`. The issuer must support the selected grants. |
| `AUTH_ROLES_CLAIM`                   | Token providers   | Override the default role source with a dot path such as `realm_access.roles`.                                                         |
| `AUTH_TIMEOUT_MS`                    | Token providers   | Set a timeout of 500 to 60000 milliseconds for provider calls. The default is `10000`.                                                 |
| `AUTH_JWT_SECRET` or `AUTH_JWKS_URL` | JWT               | Use a secret of at least 16 characters or the address of a JSON Web Key Set.                                                           |
| `AUTH_JWT_ISSUER`                    | JWT               | Expected token issuer.                                                                                                                 |
| `AUTH_JWT_AUDIENCE`                  | JWT               | Expected token audience.                                                                                                               |
| `AUTH_JWT_LOGIN_URL`                 | JWT               | Backend login endpoint.                                                                                                                |
| `AUTH_JWT_LOGIN_FORMAT`              | JWT               | Login body format. Use `form` or `json` to match the endpoint. Defaults to `form`.                                                     |
| `AUTH_JWT_REFRESH_URL`               | JWT               | Refresh endpoint, if the backend supports refresh.                                                                                     |
| `AUTH_JWT_LOGOUT_URL`                | JWT               | Logout endpoint, if the backend supports logout.                                                                                       |

By default, `oidc` and `jwt` read `roles`. Keycloak combines `realm_access.roles` with `resource_access.<client-id>.roles`. A custom claim replaces those defaults. The claim can contain an array of strings or a space-separated string.

## Seams

The dashboard registers the following providers in `apps/dashboard/config/auth.ts`.

```ts
import { resolveAuth } from "@workspace/auth/provider"
import { keycloak, oidc } from "@workspace/auth/providers/oidc"
import { jwt } from "@workspace/auth/providers/jwt"

export const auth = resolveAuth([keycloak, oidc, jwt])
```

The app imports each provider it bundles. The shared package resolves the selected definition. Server code calls `getAuthProvider(auth, options)`. The proxy calls `updateSession(request, options, auth)`.

## Keycloak methods

These methods describe server capabilities. The dashboard has no sign-in controls. For optional grants, configure both `AUTH_GRANTS` and the Keycloak client.

| Method                       | Behavior                                                                                                                                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authorization code with PKCE | Opens the Keycloak login page. The realm handles credentials, multifactor authentication (MFA), and WebAuthn. Supply `kc_idp_hint` to route social sign-in to a configured identity provider. |
| Password grant               | Posts user credentials directly to Keycloak. Enable the `password` grant and allow direct access grants on the client.                                                                        |
| Device grant                 | Lets a user approve sign-in on a second device. Enable `device` and follow the provider's polling interval.                                                                                   |
| Client credentials           | Gets a service token without a user session. Enable `client_credentials` and configure the server-side client secret.                                                                         |
| Refresh                      | Renews the app session in `proxy.ts` when the provider supplies a refresh token.                                                                                                              |
| Relying party logout         | Sends the browser to Keycloak's end-session endpoint. Register both localized return paths, `/sign-in` and `/vi/sign-in`, for the dashboard origin.                                           |

## Rules

Apply these rules when you change a provider.

- Verify JWT access tokens locally. The built-in OIDC provider rejects opaque tokens. If your issuer returns opaque tokens, [add a provider](09-add-an-auth-provider.md) that asks the issuer to validate them.
- Give every identity provider call a timeout, including discovery, key retrieval, refresh, and logout.
- Refresh session tokens only in `proxy.ts`, and clear per-state PKCE cookies during sign-out. See [the proxy](07-authentication.md#5-the-proxy).
- Use `AuthError.expected` to decide which auth errors are safe to show. Keep internal addresses in server logs and use generic browser messages. See [sign-in and sign-out actions](07-authentication.md#6-sign-in-and-sign-out-actions).
- Keep token claims small. The core splits large tokens into numbered cookies such as `<name>.0` and `<name>.1` to stay within 4096 bytes per cookie. Browsers also limit the number of cookies per site.
