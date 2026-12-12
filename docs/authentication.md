---
title: Authentication
description: "The session model: flow, data access layer and permissions."
---

# Authentication

The dashboard uses the provider selected at startup. The public site does not require a session. The code lives in `packages/auth` (`@workspace/auth`) and in the dashboard's `config/`, `lib/`, and `features/auth/`.

This page explains the session model: how a user signs in, how a request proves who they are, and where access is checked. See [auth providers](auth-providers.md) for the registered providers, their environment variables, and the Keycloak methods. See [add an auth provider](add-an-auth-provider.md) to write a new one.

## 1. Flow

The diagram shows the redirect flow. A provider with a login endpoint skips the callback and posts the credentials from a Server Action.

```
/sign-in "Continue" ── signInWithRedirectAction ──▶ provider.oauth.start
        ▼  PKCE cookie per state, then redirect to the identity provider
 identity provider login page
        ▼
/auth/callback?code&state ── oauth.exchangeCode ──▶ cookies <name>.{access,refresh,id}

Browser ─cookies─▶ proxy.ts ─▶ updateSession: verify the access token, refresh it when < 60 s are left
                      ▼
 Server Component / Action ─▶ lib/dal.ts (getSession · verifySession · requirePermission · verifySessionFresh)
                      ▼
 server.ts ─▶ apiFetch ─Bearer access token─▶ backend
```

1. Sign-in starts with a method that the selected provider supports. In the redirect flow, `signInWithRedirectAction` calls `provider.oauth.start`. It stores a PKCE cookie named after the state, so two tabs can sign in at once, and sends the browser to the identity provider.
2. `/auth/callback` calls `oauth.exchangeCode`. It checks the state against the PKCE cookie, exchanges the code, verifies the access token, and writes the token cookies. On failure it redirects to `/sign-in?error=oauth`.
3. For token-based providers, the auth core stores tokens in HTTP-only cookies. It verifies the access token locally before it trusts the claims.
4. The dashboard's `proxy.ts` calls `updateSession(request, options, auth)`. Tokens refresh only in the proxy. Keep the refreshed cookies when composing a proxy response or redirect.
5. Queries and actions call the data access layer (DAL) to verify the session and check permissions next to the data. The proxy can redirect a signed-out browser, but its check is optimistic.
6. Feature server modules send the access token as a bearer credential to the backend when the backend expects it.

Sign-out clears the session cookies and all per-state PKCE cookies. For a provider that supports RP-initiated logout, the browser also visits the provider's end-session endpoint.

### 1.1 Principles

1. **No network call to learn who the user is.** The access token is verified locally against the provider's key set or a shared secret. Verification checks the signature, the issuer, the expiry, the audience when one is configured, and that a subject exists. A token without `exp` is rejected. For Keycloak, it also requires `typ: Bearer` and that `azp` equals the client ID, so a refresh or ID token cannot pass as an access token.
2. **Tokens refresh in `proxy.ts` only.** Server Components cannot write cookies. The proxy refreshes an access token that has 60 seconds or less left.
3. **Authorize next to the data.** The DAL and Server Actions check access where the read or write happens, not in layouts. `proxy.ts` only redirects optimistically.
4. **Server Actions are public endpoints.** Each action authenticates and validates its own input.
5. **Reads use the current request.** `getInvoices` shares a result during one render with React's `cache` and stays fresh across requests. The DAL's `getSession` uses `"use cache: private"` for the session-aware shell. Keep secrets out of cache keys and tags. See [per-user data](data-fetching.md#52-per-user-data).
6. **Roles come from the verified token.** The app never reads roles from data a user can edit.

## 2. Where things are

| Location                               | Responsibility                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `apps/dashboard/config/auth.ts`        | Registers provider definitions and resolves the selected provider with `resolveAuth(providers)`.           |
| `apps/dashboard/lib/auth.ts`           | `getAuthProvider()` binds the selected provider to the dashboard cookie.                                   |
| `apps/dashboard/proxy.ts`              | Calls `updateSession(request, options, auth)` for session updates.                                         |
| `apps/dashboard/lib/dal.ts`            | Reads the session and enforces permissions.                                                                |
| `apps/dashboard/config/permissions.ts` | Uses `definePermissions` to map roles to application permissions.                                          |
| `apps/dashboard/config/routes.ts`      | Lists the sign-in, callback, and expiry paths, and which paths need a session.                             |
| `apps/dashboard/config/navigation.ts`  | Filters links by permission.                                                                               |
| `apps/dashboard/features/auth/`        | `signInWithPasswordAction`, `signInWithRedirectAction`, `signOutAction`, and the sign-in form.             |
| `apps/dashboard/app/auth/`             | The `callback` and `expired` Route Handlers. They live outside `[locale]`.                                 |
| `packages/auth`                        | Defines the provider contract, verifies token-based sessions, and manages their cookies and proxy refresh. |

The dashboard registers its session cookie in one place. Apps on the same host, such as `localhost` in development, need distinct names, or their sessions overwrite each other:

```ts
// apps/dashboard/config/auth.ts
export const AUTH_OPTIONS = {
  cookieName: "foundry-dashboard-auth",
} as const satisfies AuthOptions

export const auth = resolveAuth([keycloak, oidc, jwt])
```

`getAuthProvider(auth, options)` gives server code the selected `AuthProvider`. The dashboard wraps it in `lib/auth.ts`, so features call `getAuthProvider()` with no arguments.

| Export of `@workspace/auth`   | What it gives                                                                    |
| ----------------------------- | -------------------------------------------------------------------------------- |
| `@workspace/auth/provider`    | `resolveAuth`, `defineAuthProvider`, and `commonAuthEnv` for provider authors.   |
| `@workspace/auth/providers/*` | The provider definitions the app registers: `oidc` (with `keycloak`) and `jwt`.  |
| `@workspace/auth/server`      | `getAuthProvider(auth, options)`. It is `server-only`.                           |
| `@workspace/auth/proxy`       | `updateSession(request, options, auth)` and `redirectWithSession(url, session)`. |
| `@workspace/auth/permissions` | `definePermissions`.                                                             |
| `@workspace/auth/errors`      | `AuthError`, `TokenError`, `isExpectedAuthError`, and `isRejectedGrant`.         |
| `@workspace/auth/types`       | `Session`, `AuthProvider`, `AuthOptions`, and `AuthCapabilities`.                |

`Session` is provider-agnostic. `accessToken` goes to the backend as the bearer credential, and permissions derive from `roles`:

```ts
// packages/auth/src/types.ts
export type Session = {
  userId: string
  accessToken: string
  name: string | null
  email: string | null
  roles: string[]
}
```

### 2.1 Capabilities

`provider.capabilities` says what the selected provider can do: `redirect`, `password`, `device`, and `service`. The sign-in page reads it and shows only the methods that exist. The page waits for the provider under `<Suspense>`, because the provider is not configured at build time:

```tsx
// app/[locale]/(auth)/sign-in/page.tsx
async function Methods({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/sign-in">["searchParams"]
}) {
  // Request data first: while prerendering it suspends, so the provider (absent at build) is never built.
  const { error } = await searchParams
  const provider = await getAuthProvider()
  return (
    <SignInForm
      methods={{
        redirect: provider.capabilities.redirect,
        password: provider.capabilities.password,
      }}
      redirectAction={signInWithRedirectAction}
      passwordAction={signInWithPasswordAction}
      initialError={error === "oauth" ? "oauth" : undefined}
    />
  )
}
```

A method the provider does not have throws an `AuthError` that names the provider and the method. A build never contacts the provider. If the variables are missing during a build, `resolveAuth` returns a placeholder that throws only when something uses it.

## 3. Permissions

`definePermissions` turns a role matrix into data. The invoice permissions are `invoices:read` and `invoices:write`. The matrix grants them to `admin`, `member`, and `viewer`:

```ts
// apps/dashboard/config/permissions.ts
export const { roles, permissionsOf, can } = definePermissions({
  admin: ["invoices:read", "invoices:write"],
  member: ["invoices:read", "invoices:write"],
  viewer: ["invoices:read"],
})

export type Permission = Parameters<typeof can>[1]
```

`can(session.roles, "invoices:write")` answers a yes or no. A role the matrix does not list grants nothing, which is least privilege. Roles come from the claim named by `AUTH_ROLES_CLAIM`, so the identity provider's role names must match the matrix keys.

Checks come in three layers, each late enough to be trusted:

| Layer   | Check                                                                          | Failure                                                 |
| ------- | ------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Route   | A gate renders `requirePermission` under `<Suspense>`, as `invoices/new` does. | `forbidden.tsx` (403)                                   |
| Data    | The query or action calls `requirePermission` before it reads or writes.       | `forbidden.tsx` (403)                                   |
| Backend | The backend enforces its own rules on every request.                           | An `ApiError` (4xx), which an action returns as a value |

Navigation filtering and UI conditions hide what a role cannot use. They are not protection. The DAL and the backend enforce access. To add a permission, add it to the matrix. The `Permission` type updates from the matrix, so a misspelled name fails the type check.

## 4. Session checks

| DAL helper             | Use                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `getSession`           | Read the current session. It uses `"use cache: private"` for session-aware UI.                  |
| `verifySession`        | Require a valid session in a page query or Server Action.                                       |
| `requirePermission`    | Require the named permission in a page query or Server Action.                                  |
| `requireApiPermission` | Require the named permission in an API Route Handler.                                           |
| `verifySessionFresh`   | Ask the provider whether the session is still valid, when it can, before a sensitive operation. |

Without a session, `verifySession` redirects to `/auth/expired`, a Route Handler that clears the cookies and then goes to sign-in. A render cannot delete cookies, and the clearing also breaks any redirect loop between the proxy and the DAL. `requirePermission` calls `forbidden()` when the roles lack the permission:

```ts
// apps/dashboard/lib/dal.ts
export const verifySession = cache(async (): Promise<Session> => {
  const session = await getSession()
  if (!session) redirect(await sessionExpiredPath())
  return session
})

export const requirePermission = cache(
  async (permission: Permission): Promise<Session> => {
    const session = await verifySession()
    if (!can(session.roles, permission)) forbidden()
    return session
  }
)
```

Call these helpers close to the data, in the query or the action, and not in a layout. A shared layout stays mounted when the page changes, so a check there does not run again for each page. Both helpers are wrapped in React's `cache`, so repeated calls in one render share one check.

`verifySessionFresh` costs a network round trip. Use it for sensitive actions such as changing a password, deleting an account, or taking a payment. It asks the provider whether the session was revoked. A provider without introspection returns the verified session, because refreshing belongs to the proxy. Call it from a Server Action or a Route Handler, because some providers rotate cookies there.

Treat every Server Action as a public endpoint. Authorize it and validate its input. For signed-in page reads, see [per-user data](data-fetching.md#52-per-user-data).

## 5. The proxy

`proxy.ts` calls `updateSession` first, then applies route rules. `updateSession` returns a response that carries any refreshed cookies and an `isAuthenticated` flag:

1. If the browser sent no access token and no refresh token, the user is signed out.
2. If the access token verifies and has more than 60 seconds left, nothing changes.
3. Otherwise the proxy asks the provider to refresh. It writes the new tokens to the request, so the Server Components that render next see them, and to the response, so the browser keeps them. Refresh tokens are single-use, so several requests of one page load share the first refresh for 10 seconds in each process. Several server instances need a shared lock or sticky sessions.
4. A refresh that fails with an outage keeps the cookies and the user stays signed in, so the next request retries. Only a refresh the provider rejects for good (`invalid_grant`) deletes the cookies. A wrong client secret (`invalid_client`) is a deployment mistake and does not sign anyone out.

A redirect built from scratch drops the refreshed cookies and loses the single-use refresh token. Build proxy redirects with `redirectWithSession(url, response)`. The dashboard proxy does this for both protected-path and sign-in redirects:

```ts
// apps/dashboard/proxy.ts
if (isProtectedPath(pathname) && !isAuthenticated)
  return redirectWithSession(localized(SIGN_IN_PATH), response)
if (isAuthenticated && (AUTH_PAGES as readonly string[]).includes(pathname))
  return redirectWithSession(localized(HOME_PATH), response)
return withSession(handleI18nRouting(request), response)
```

The proxy check is optimistic. It reads only the cookies. A user with a revoked session can pass it until the DAL or the backend refuses them. Keep the proxy fast: it must not fetch data or run authorization.

## 6. Sign-in and sign-out actions

The actions in `features/auth/actions.ts` are provider-agnostic. They call the `AuthProvider` contract and never name a provider.

Password sign-in validates the form, calls the provider, and shows an error only when the provider's own answer is safe to show:

```ts
// apps/dashboard/features/auth/actions.ts
try {
  const provider = await getAuthProvider()
  await provider.signInWithPassword(parsed.data.username, parsed.data.password)
} catch (error) {
  // Only the identity provider's own answer (wrong password) is safe to show; an outage throws.
  if (isExpectedAuthError(error)) return { ok: false, error: "credentials" }
  throw error
}
return redirect({ href: HOME_PATH, locale: await getLocale() })
```

`AuthError.expected` marks an error as safe to display: a wrong password, a rejected code, or an expired state. `TokenError` sets it for a `4xx` answer from the token endpoint and not for a `5xx`. Display an auth error only when `isExpectedAuthError` is true. Log unexpected failures on the server and show a generic message. Never match on the message text.

Redirect sign-in stores the page language in the `NEXT_LOCALE` cookie, because `/auth/callback` has no `[locale]` segment. The callback reads it to bring the user back in the same language. The action then redirects to the provider's URL with `redirectExternal`.

Sign-out asks the provider for an end-session URL. A provider with RP-initiated logout returns one, and the action sends the browser there. The provider returns the browser to the sign-in page. Other providers clear the cookies in the action and the action redirects to sign-in. Cookies are cleared in both cases, even when the provider call fails.

## 7. Cookies

The core writes one cookie per token with the dashboard's cookie name as the prefix: `<name>.access`, `<name>.refresh`, and `<name>.id`. Each is `httpOnly` and `sameSite: "lax"`, and `secure` in production. The access cookie lives as long as the token, 300 seconds when the provider does not say. The refresh and ID cookies default to 30 days. A token too long for one cookie is split into numbered chunks and read back as one value. See [auth providers](auth-providers.md#rules).

Each sign-in attempt writes `<name>.pkce.<state>` for 10 minutes. The state is part of the cookie name, so it must match `^[\w-]{1,64}$`. `exchangeCode` rejects a state that does not match this pattern, a missing or expired PKCE cookie, and a state that differs from the one stored. Each case is an expected `AuthError`, so the callback sends the user back to sign-in with an error. It deletes the PKCE cookie as soon as it reads it, so a code cannot be replayed.

## 8. Backend requests

Feature server modules send `session.accessToken` to the backend through `apiFetch`. The backend verifies the token again. Handlers under `/api` use `requireApiPermission` and `respondError`. They return JSON with status `401` for a missing or rejected session and `403` for insufficient permission. Use `onUnauthorized: "throw"` for backend calls on this path so the handler can return JSON. Reserve redirects for page flows.

Log the internal API address on the server when diagnosing a connection failure. Send the browser a generic error message. See [Route Handlers](data-fetching.md#74-route-handlers).

## 9. Tests

The auth rules have unit tests. Run them after any change to the core:

| Test                                                   | What it covers                                                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `packages/auth/src/__tests__/claims.test.ts`           | Token verification: issuer, audience, `exp`, `typ`, `azp`, and role claims.                       |
| `packages/auth/src/__tests__/proxy.test.ts`            | The refresh rules: 60-second margin, outage versus rejected grant, and cookie handling.           |
| `packages/auth/src/__tests__/server.test.ts`           | The provider contract: sign-in, sign-out, and the PKCE state checks.                              |
| `packages/auth/src/__tests__/cookies.test.ts`          | Cookie names and chunking.                                                                        |
| `apps/dashboard/lib/__tests__/dal-permissions.test.ts` | `requirePermission` and `requireApiPermission` for no session, a denied role, and a granted role. |
| `apps/dashboard/e2e/smoke.spec.ts`                     | Signed-out redirect, JSON `401` from `/api`, sign-in, and a viewer who cannot write.              |

Run `pnpm --filter @workspace/auth test` and `pnpm --filter dashboard test` for the unit tests. The end-to-end spec runs against a mock API that signs JWTs with a test secret.
