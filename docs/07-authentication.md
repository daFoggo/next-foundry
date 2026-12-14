---
title: Authentication
description: How the dashboard verifies sessions, refreshes tokens, and checks permissions.
---

# Authentication

The dashboard uses the provider that `AUTH_PROVIDER` selects at startup. The public site at `apps/web` needs no session.

> The dashboard redirects signed-out visitors from `/` to `/sign-in`. That page shows a heading without a form. The sign-in actions exist, but the page does not call them.

For configuration, see [auth providers](08-auth-providers.md). To integrate another service, see [add an auth provider](09-add-an-auth-provider.md).

## 1. Flow

A session identifies a user and carries the roles that the dashboard uses to check permissions. The built-in providers create a session in one of two ways.

- For password sign-in, `signInWithPasswordAction` validates the credentials and calls the provider's login method.
- For redirect sign-in, `signInWithRedirectAction` calls `provider.oauth.start` and redirects the browser to the identity provider. The provider sends the browser back to `/auth/callback` with a code and state. The callback calls `oauth.exchangeCode` to check the state and exchange the code for tokens.

Both methods verify the access token before writing cookies. On later requests, the proxy checks whether to refresh the tokens. The data access layer (DAL) verifies the session and checks permissions before the dashboard reads or writes protected data.

### 1.1 Principles

- Verify the token signature and require a subject (`sub`) and an expiration time (`exp`). Verification runs locally, but discovery and signing key retrieval can require network requests.
- Check the issuer and audience when configured. Keycloak also requires `azp` to match the client identifier. The verifier rejects a nonempty `typ` other than `Bearer`.
- Read roles only from the verified token. Check permissions at each protected read or write. A shared layout can stay mounted across navigations.
- Validate input in every Server Action and authorize each protected operation. Keep secrets out of cache keys and tags. See [per-user data](05-data-fetching.md#52-per-user-data).

## 2. Where things are

Start with the file that owns the behavior you want to change.

| Location                               | Responsibility                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `apps/dashboard/config/auth.ts`        | Registers provider definitions and resolves the selected provider with `resolveAuth(providers)`.           |
| `apps/dashboard/lib/auth.ts`           | `getAuthProvider()` binds the selected provider to the dashboard cookie.                                   |
| `apps/dashboard/proxy.ts`              | Calls `updateSession(request, options, auth)` for session updates.                                         |
| `apps/dashboard/lib/dal.ts`            | Reads the session and enforces permissions.                                                                |
| `apps/dashboard/config/permissions.ts` | Uses `definePermissions` to map roles to application permissions.                                          |
| `apps/dashboard/config/routes.ts`      | Lists the sign-in, callback, and expiry paths, and which paths need a session.                             |
| `apps/dashboard/features/auth/`        | `signInWithPasswordAction`, `signInWithRedirectAction`, and `signOutAction`.                               |
| `apps/dashboard/app/auth/`             | The `callback` and `expired` Route Handlers. They live outside `[locale]`.                                 |
| `packages/auth`                        | Defines the provider contract, verifies token-based sessions, and manages their cookies and proxy refresh. |

Apps on the same host share cookies across ports. Give each app a distinct cookie name in its configuration. The dashboard uses this prefix.

```ts
// apps/dashboard/config/auth.ts
export const AUTH_OPTIONS = {
  cookieName: "foundry-dashboard-auth",
} as const satisfies AuthOptions

export const auth = resolveAuth([keycloak, oidc, jwt])
```

`getAuthProvider(auth, options)` gives server code the selected `AuthProvider`. The dashboard wraps it in `lib/auth.ts`, so features call `getAuthProvider()` with no arguments.

See the [package exports](../packages/auth/README.md) for the public imports.

Every provider returns the same `Session` shape. Keep `accessToken` on the server and use `roles` for permission checks.

```ts
// packages/auth/src/types.ts
export type Session = {
  userId: string
  accessToken: string
  name: string | null
  email: string | null
  picture?: string
  roles: string[]
}
```

The auth core reads an optional HTTPS `picture` URL from the verified access token. The dashboard does not display it.

### 2.1 Capabilities

`provider.capabilities` reports whether the provider supports `redirect`, `password`, `device`, or `service`. Check the matching flag before you call a method. Unsupported methods throw `AuthError`.

During a build, `resolveAuth` can return a placeholder for an unknown or misconfigured provider. The placeholder throws on use. At runtime, invalid configuration fails when the dashboard resolves the provider.

## 3. Permissions

In `apps/dashboard/config/permissions.ts`, `definePermissions` maps roles to the permissions that protect `/api/invoices`.

| Request              | Required permission | Roles with access           |
| -------------------- | ------------------- | --------------------------- |
| `GET /api/invoices`  | `invoices:read`     | `admin`, `member`, `viewer` |
| `POST /api/invoices` | `invoices:write`    | `admin`, `member`           |

For example, `can(["viewer"], "invoices:write")` returns `false`. Unknown roles grant nothing. The `Permission` type derives from the matrix, so adding a permission there also updates the type.

The Route Handler checks access before it calls the backend. The backend must enforce its own rules on every request.

## 4. Session checks

Choose a helper from `apps/dashboard/lib/dal.ts` based on how the caller handles a missing session.

| DAL helper             | Use                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `getSession`           | Read the current session. It uses `"use cache: private"` for session-aware UI.                  |
| `verifySession`        | Require a valid session in a page query or Server Action.                                       |
| `requirePermission`    | Require the named permission in a page query or Server Action.                                  |
| `requireApiPermission` | Require the named permission in an API Route Handler.                                           |
| `verifySessionFresh`   | Ask the provider whether the session is still valid, when it can, before a sensitive operation. |

For page requests, `verifySession` redirects a signed-out user to `/auth/expired` with the current locale. This Route Handler clears cookies before returning to sign-in. A Server Component cannot delete cookies. The handler skips sign-out for cross-site requests.

`requirePermission` calls `verifySession` and then `forbidden()` if the roles lack access. React's `cache` shares repeated checks within a render. Put session-dependent page content inside a local `<Suspense>` boundary.

Use `verifySessionFresh` in a Server Action or Route Handler before a sensitive operation such as account deletion. The OpenID Connect and Keycloak providers call the issuer's UserInfo endpoint when available. Without that endpoint or a provider check, the helper relies on the verified token. You still need to check permissions.

## 5. The proxy

`apps/dashboard/proxy.ts` calls `updateSession(request, AUTH_OPTIONS, auth)` before it applies route rules. Only the proxy refreshes tokens. The result includes a response with any updated cookies and an `isAuthenticated` flag.

| Token state or refresh result                                  | Proxy behavior                                                                                         |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| The access token verifies and has more than 60 seconds left.   | The proxy accepts the session without a refresh.                                                       |
| The access token fails that check and no refresh token exists. | The proxy treats the request as signed out.                                                            |
| A refresh token exists and the session needs renewal.          | The proxy requests tokens, updates request and response cookies, and verifies the new access token.    |
| The provider returns HTTP 400 with `invalid_grant`.            | The proxy deletes the token cookies.                                                                   |
| A refresh fails during an outage or with `invalid_client`.     | The proxy keeps cookies for a retry. It accepts the session only if the current access token verified. |

The built-in engines share a refresh for the same token for 10 seconds within one process. If your issuer rotates single-use refresh tokens across several instances, coordinate refreshes or use sticky sessions.

Use `redirectWithSession(url, response)` for redirects. A new response can lose the rotated refresh token. For localized pages, `withSession` copies the cookies and cache headers to the locale response.

The proxy removes the locale prefix before it checks paths. It protects only `/` and sends signed-in visitors away from `/sign-in`. Requests under `/api/` and `/auth/` skip page redirects. Each protected handler must still authorize the request.

## 6. Sign-in and sign-out actions

The Server Actions in `apps/dashboard/features/auth/actions.ts` use the shared `AuthProvider` contract.

- `signInWithPasswordAction` returns `{ ok: false, error: "credentials" }` for invalid input or an expected provider error. It rethrows unexpected failures and redirects to the localized home page on success.
- `signInWithRedirectAction` stores the page language in `NEXT_LOCALE`. The callback lives outside `[locale]` and reads this cookie to choose the return language. A missing code or failed exchange redirects to the localized sign-in page with `?error=oauth`.
- `signOutAction` passes the localized sign-in address to `provider.signOut`. If the provider returns an end-session address, the action redirects there. Otherwise, it returns directly to sign-in. The built-in providers clear local session and pending sign-in cookies even if remote logout fails.

Use `isExpectedAuthError` to classify failures. `TokenError` marks 4xx responses as expected and 5xx responses as unexpected. Keep internal details in server logs and return a generic message to the browser.

## 7. Cookies

The dashboard uses `foundry-dashboard-auth` as the prefix for each token cookie. The core sets `httpOnly`, `sameSite: "lax"`, and, in production, `secure`.

| Suffix            | Contents                                                                 | Lifetime                        |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------- |
| `.access`         | Access token                                                             | `expires_in` or 300 seconds     |
| `.refresh`, `.id` | Refresh token and identity token, when present                           | `refresh_expires_in` or 30 days |
| `.pkce.<state>`   | Proof Key for Code Exchange (PKCE) verifier, state, and redirect address | 10 minutes                      |

Each redirect attempt uses a separate state so two tabs can sign in independently. `exchangeCode` requires the state to match `^[\w-]{1,64}$`. It reads and deletes the matching cookie, then rejects missing, expired, or mismatched state. For large tokens, see the [cookie size rules](08-auth-providers.md#rules).

## 8. Backend requests

Feature server modules send `session.accessToken` to the backend through `apiFetch`. The backend verifies the token again. Handlers under `/api` use `requireApiPermission` and `respondError`. They return JSON with status `401` for a missing or rejected session and `403` for insufficient permission. Use `onUnauthorized: "throw"` for backend calls on this path so the handler can return JSON. Reserve redirects for page flows.

Log the internal API address on the server when diagnosing a connection failure. Send the browser a generic error message. See [Route Handlers](05-data-fetching.md#74-route-handlers).

## 9. Tests

Use these tests to find the expected behavior before changing a session check.

| Test                                                      | What it covers                                                                               |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `packages/auth/src/__tests__/claims.test.ts`              | Token verification: issuer, audience, `exp`, `typ`, `azp`, and role claims.                  |
| `packages/auth/src/__tests__/proxy.test.ts`               | The refresh rules: 60-second margin, outage versus rejected grant, and cookie handling.      |
| `packages/auth/src/__tests__/server.test.ts`              | The provider contract: sign-in, sign-out, and the PKCE state checks.                         |
| `packages/auth/src/__tests__/cookies.test.ts`             | Cookie names and chunking.                                                                   |
| `apps/dashboard/lib/__tests__/dal-permissions.test.ts`    | Page access for anonymous visitors, denied roles and authorized users.                       |
| `apps/dashboard/app/api/invoices/__tests__/route.test.ts` | Invoice write permissions, input validation and the backend request.                         |
| `apps/dashboard/e2e/smoke.spec.ts`                        | Signed-out redirect, absent form, JSON `401`, Vietnamese heading, and missing callback code. |

Run the unit tests from the repository root. The browser tests run separately.

```sh
pnpm turbo run test --filter=@workspace/auth --filter=dashboard
pnpm turbo run test:e2e --filter=dashboard
```
