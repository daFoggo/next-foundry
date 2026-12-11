# Auth providers

The dashboard selects one registered provider at startup. The implementation and provider definitions live in `@workspace/auth`. Each provider validates its own environment variables.

| `AUTH_PROVIDER` | Import                           | Use                                                                                                                      |
| --------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `oidc`          | `@workspace/auth/providers/oidc` | OpenID Connect with authorization code and proof key for code exchange (PKCE). The issuer must return JWT access tokens. |
| `keycloak`      | `@workspace/auth/providers/oidc` | OpenID Connect with Keycloak-specific options and opt-in grants.                                                         |
| `jwt`           | `@workspace/auth/providers/jwt`  | A backend that issues JWT access tokens, such as a FastAPI service with a login endpoint.                                |

## Environment

Set `AUTH_PROVIDER` to the ID that the app registers. Supply server credentials through the deployment environment.

| Variable                             | Used by           | Meaning                                                                                                                                |
| ------------------------------------ | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_ISSUER`                        | OIDC and Keycloak | Issuer URL. For Keycloak, use the realm issuer URL.                                                                                    |
| `AUTH_CLIENT_ID`                     | OIDC and Keycloak | Registered client ID.                                                                                                                  |
| `AUTH_CLIENT_SECRET`                 | OIDC and Keycloak | Client secret for a confidential client.                                                                                               |
| `AUTH_SCOPE`                         | OIDC and Keycloak | Requested scopes. Defaults to `openid profile email`.                                                                                  |
| `AUTH_AUDIENCE`                      | OIDC and Keycloak | Expected access-token audience when configured.                                                                                        |
| `AUTH_GRANTS`                        | OIDC and Keycloak | Comma-separated opt-in grants. Values are `password`, `device`, and `client_credentials`. The issuer must support the selected grants. |
| `AUTH_ROLES_CLAIM`                   | Token providers   | Claim path that supplies application roles.                                                                                            |
| `AUTH_TIMEOUT_MS`                    | Token providers   | Time limit in milliseconds for identity provider calls. Defaults to `10000`.                                                           |
| `AUTH_JWT_SECRET` or `AUTH_JWKS_URL` | JWT               | Verification secret or URL for the JSON Web Key Set.                                                                                   |
| `AUTH_JWT_ISSUER`                    | JWT               | Expected token issuer.                                                                                                                 |
| `AUTH_JWT_AUDIENCE`                  | JWT               | Expected token audience.                                                                                                               |
| `AUTH_JWT_LOGIN_URL`                 | JWT               | Backend login endpoint.                                                                                                                |
| `AUTH_JWT_LOGIN_FORMAT`              | JWT               | Login body format. Use `form` or `json` to match the endpoint. Defaults to `form`.                                                     |
| `AUTH_JWT_REFRESH_URL`               | JWT               | Refresh endpoint, if the backend supports refresh.                                                                                     |
| `AUTH_JWT_LOGOUT_URL`                | JWT               | Logout endpoint, if the backend supports logout.                                                                                       |

## Seams

Register the providers the application needs in `apps/dashboard/config/auth.ts`.

```ts
import { resolveAuth } from "@workspace/auth/provider"
import { keycloak, oidc } from "@workspace/auth/providers/oidc"
import { jwt } from "@workspace/auth/providers/jwt"

export const auth = resolveAuth([keycloak, oidc, jwt])
```

An app bundles the provider modules it imports. The auth core does not import provider modules. Server code uses `getAuthProvider(auth, options)`. The proxy uses `updateSession(request, options, auth)`. Application code works with the same `AuthProvider` and `Session` contracts for every registration.

## Keycloak methods

| Method                       | Behavior                                                                                                                                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authorization code with PKCE | Opens the Keycloak login page. The realm handles credentials, multifactor authentication (MFA), and WebAuthn. Supply `kc_idp_hint` to route social sign-in to a configured identity provider. |
| Password grant               | Posts user credentials directly to Keycloak. Enable the `password` grant and allow direct access grants on the client.                                                                        |
| Device grant                 | Lets a user approve sign-in on a second device. Enable `device` and follow the provider's polling interval.                                                                                   |
| Client credentials           | Gets a service token without a user session. Enable `client_credentials` and configure the server-side client secret.                                                                         |
| Refresh                      | Renews the app session in `proxy.ts` when the provider supplies a refresh token.                                                                                                              |
| RP-initiated logout          | Sends the browser to Keycloak's end-session endpoint. Register both localized return paths, `/sign-in` and `/vi/sign-in`, for the dashboard origin.                                           |

## Rules

- Verify JWT access tokens locally. The `oidc` provider requires JWT access tokens: an opaque token is rejected at sign-in with a message saying so. For a provider that issues opaque tokens, write a provider that introspects them (see Adding a provider).
- Give every identity provider call a timeout, including discovery, key retrieval, refresh, and logout.
- Refresh session tokens only in `proxy.ts`. Clear per-state PKCE cookies during sign-out.
- Use `AuthError.expected` to decide which auth errors are safe to show. Keep internal addresses in server logs and use generic browser messages.
- A token that does not fit one cookie (4096 bytes with name and attributes) is stored in numbered chunks (`<name>.0`, `<name>.1`) and read back transparently. Browsers also cap the total cookies per site, so still keep token claims small.

## Adding a provider

1. Create `packages/auth/src/providers/<id>/`. Add the Zod schema for the provider's variables.
2. Register the definition with `defineAuthProvider({ id, schema, create })`. Use relative imports inside the package.
3. For a token backend, return an engine from `create`. The engine handles provider calls and access-token verification. The core manages the session cookies and proxy refresh.
4. For a service that owns its session, such as Better Auth, Auth.js, or Clerk, return the `custom` branch of `AuthBackend`. Implement `custom.getProvider(options)` to supply the `AuthProvider` contract and `custom.updateSession(request, options)` to handle the proxy step.
5. Export the definition from `src/providers/<id>/provider.ts`. The `./providers/*` entry in `packages/auth/package.json` exposes it as `@workspace/auth/providers/<id>`. Import it in the app and add it to the list passed to `resolveAuth`.
6. Test valid and missing configuration, session verification, and the supported sign-in and sign-out flows. Test refresh if the provider supports it.

A provider can move to a separate package later with the same registration contract.
