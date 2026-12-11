# Dashboard infrastructure

Use `lib/` for code shared across features. Mark modules that handle server credentials or backend I/O with `import "server-only"`.

| File               | Responsibility                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dal.ts`           | `getSession` uses `"use cache: private"`. `verifySession`, `requirePermission`, `requireApiPermission`, and `verifySessionFresh` enforce access near the data.      |
| `http.ts`          | `apiFetch` and `apiResponse` handle backend requests. Failures throw `ApiError`. Choose `onUnauthorized: "redirect"` for page flows or `"throw"` for JSON handlers. |
| `respond.ts`       | `respondError` converts safe failures to JSON responses.                                                                                                            |
| `errors.ts`        | `ApiError`, `isExpectedDataError`, and `errorCode` classify backend failures.                                                                                       |
| `action-result.ts` | Shared result types for Server Actions.                                                                                                                             |
| `env.ts`           | Validated server-only environment variables.                                                                                                                        |
| `env.public.ts`    | Validated browser-safe environment variables.                                                                                                                       |

See [data fetching](../../../docs/data-fetching.md) and [authentication](../../../docs/authentication.md).
