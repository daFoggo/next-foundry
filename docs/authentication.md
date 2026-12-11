---
title: Authentication
description: "The session model: flow, data access layer and permissions."
group: architecture
---

# Authentication

The dashboard uses the provider selected at startup. The public site does not require a session. See [auth providers](auth-providers.md) for configuration and supported sign-in methods.

## 1. Flow

1. Sign-in starts with a method supported by the selected provider. In the redirect flow, `/auth/callback` exchanges the authorization code after checking the state and the proof key for code exchange (PKCE).
2. For token-based providers, the auth core stores tokens in HTTP-only cookies. It verifies the access token locally before it trusts the claims.
3. The dashboard's `proxy.ts` calls `updateSession(request, options, auth)`. Tokens refresh only in the proxy. Keep the refreshed cookies when composing a proxy response or redirect.
4. Queries and actions call the data access layer (DAL) to verify the session and check permissions next to the data. The proxy can redirect a signed-out browser, but its check is optimistic.
5. Feature server modules send the access token as a bearer credential to the backend when the backend expects it.

Sign-out clears the session cookies and all per-state PKCE cookies. For a provider that supports RP-initiated logout, the browser also visits the provider's end-session endpoint.

## 2. Where things are

| Location                               | Responsibility                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `apps/dashboard/config/auth.ts`        | Registers provider definitions and resolves the selected provider with `resolveAuth(providers)`.           |
| `apps/dashboard/proxy.ts`              | Calls `updateSession(request, options, auth)` for session updates.                                         |
| `apps/dashboard/lib/dal.ts`            | Reads the session and enforces permissions.                                                                |
| `apps/dashboard/config/permissions.ts` | Uses `definePermissions` to map roles to application permissions.                                          |
| `apps/dashboard/config/navigation.ts`  | Filters links by permission.                                                                               |
| `packages/auth`                        | Defines the provider contract, verifies token-based sessions, and manages their cookies and proxy refresh. |

`getAuthProvider(auth, options)` gives server code the selected `AuthProvider`. Its `Session` contains `userId`, `accessToken`, `name`, `email`, and `roles`. Use distinct cookie names for authenticated apps on the same host.

### Permissions

The invoice permissions are `invoices:read` and `invoices:write`. The app's role matrix defines the grants for `admin`, `member`, and `viewer`. Check `invoices:read` when reading invoices and `invoices:write` before changing one. Navigation filtering hides links. The DAL and backend enforce access.

## 3. Session checks

| DAL helper             | Use                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `getSession`           | Read the current session. It uses `"use cache: private"` for session-aware UI.                  |
| `verifySession`        | Require a valid session in a page query or Server Action.                                       |
| `requirePermission`    | Require the named permission in a page query or Server Action.                                  |
| `requireApiPermission` | Require the named permission in an API Route Handler.                                           |
| `verifySessionFresh`   | Ask the provider whether the session is still valid, when it can, before a sensitive operation. |

Treat every Server Action as a public endpoint. Authorize it and validate its input. For signed-in page reads, see [per-user data](data-fetching.md#52-per-user-data).

Display an auth error only when `AuthError.expected` marks it safe. Log unexpected failures on the server and return a generic message.

## 4. Backend requests

Handlers under `/api` use `requireApiPermission` and `respondError`. They return JSON with status `401` for a missing or rejected session and `403` for insufficient permission. Use `onUnauthorized: "throw"` for backend calls on this path so the handler can return JSON. Reserve redirects for page flows.

Log the internal API address on the server when diagnosing a connection failure. Send the browser a generic error message. See [Route Handlers](data-fetching.md#74-route-handlers).
