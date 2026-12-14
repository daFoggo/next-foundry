# Dashboard infrastructure

Use `lib/` for code that multiple dashboard features share. Start modules that access credentials or the backend with `import "server-only"`.

## Check access

Choose a function in the [data access layer](dal.ts) based on the caller.

| Caller                                      | Function               | Failure behavior                                                                    |
| ------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------- |
| Page that requires a session                | `verifySession`        | A missing session redirects to `/auth/expired`.                                     |
| Query or action that requires a permission  | `requirePermission`    | The same redirect applies. A missing permission triggers `forbidden()`.             |
| Route Handler under `/api/`                 | `requireApiPermission` | Return the supplied response for a missing session (401) or permission (403).       |
| Sensitive action that needs a fresh session | `verifySessionFresh`   | The provider checks for revocation. A missing session redirects to `/auth/expired`. |

`getSession` uses `"use cache: private"` and can return `null`. A fresh session check still requires a separate permission check.

## Call the backend

Use [http.ts](http.ts) in a feature's `server.ts`. Choose `apiFetch` for JSON or `apiResponse` for a file or stream. Validate JSON against the feature schema.

For pages and Server Actions, keep the default `onUnauthorized: "redirect"`. For JSON handlers, set `onUnauthorized: "throw"` and pass failures to `respondError`.

The other modules support these calls and the app configuration.

| Module                                              | Responsibility                                                                            |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [auth.ts](auth.ts)                                  | `getAuthProvider` binds the provider to the dashboard cookie.                             |
| [url.ts](url.ts)                                    | `apiUrl` preserves the base path when it builds a backend URL.                            |
| [errors.ts](errors.ts)                              | `ApiError`, `isExpectedDataError`, and `errorCode` classify failures.                     |
| [respond.ts](respond.ts)                            | `respondError` converts failures to JSON without exposing private details.                |
| [action-result.ts](action-result.ts)                | Server Actions share these result types.                                                  |
| [env.ts](env.ts) and [env.public.ts](env.public.ts) | The first validates server settings. The second validates public settings.                |
| [csp.ts](csp.ts)                                    | The proxy uses `contentSecurityPolicy` to build the response header.                      |
| [zod-config.ts](zod-config.ts)                      | `instrumentation-client.ts` imports this module to disable Zod's runtime code generation. |

See [data fetching](../../../docs/05-data-fetching.md) and [authentication](../../../docs/07-authentication.md) for examples.
