---
title: Data fetching and caching
description: How the dashboard reads, caches and writes data.
group: architecture
---

# Data fetching, caching and mutation

The dashboard reads through Server Components and writes through Server Actions. Its data access layer (DAL) checks access close to each read or write. See [authentication](authentication.md) for session handling.

## 1. Mental model

With Cache Components, a route can send its static shell while runtime content streams. Choose how each read should run.

| Work                                                     | Placement                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------- |
| Static markup or shared data with a cache lifetime       | Render in the shell when the read qualifies for prerendering. |
| Fresh data or request values                             | Read inside an async child under `<Suspense>`.                |
| The same authorized query called twice during one render | Wrap the query in React's `cache`.                            |

For a synchronous request-time value such as `Date.now()`, call `await io()` from `next/cache` before reading it under `<Suspense>`. To reuse the value, calculate it inside a cache scope with a defined lifetime.

## 2. Where code lives

| Location                          | Responsibility                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| `app/`                            | Call queries and compose components and fallbacks.                                  |
| `features/invoices/schemas.ts`    | Validate form input and the invoice record returned by the backend.                 |
| `features/invoices/server.ts`     | Perform server-only backend requests and parse the result.                          |
| `features/invoices/queries.ts`    | Check `invoices:read` and read data for Server Components.                          |
| `features/invoices/actions.ts`    | Check `invoices:write` and apply mutations.                                         |
| `lib/dal.ts`                      | Read sessions and enforce page, action, and API permissions.                        |
| `lib/http.ts`                     | Send requests via `apiFetch` and `apiResponse`. Backend failures throw `ApiError`.  |
| `lib/errors.ts`                   | Define `ApiError` and classify failures with `isExpectedDataError` and `errorCode`. |
| `lib/respond.ts`                  | Turn API failures into safe JSON via `respondError`.                                |
| `lib/action-result.ts`            | Share result types across Server Actions and forms.                                 |
| `lib/env.ts`, `lib/env.public.ts` | Validate server-only configuration and browser-safe configuration.                  |

See [dashboard infrastructure](../apps/dashboard/lib/README.md) for file ownership.

## 3. Choosing how to read data

| Need                                         | Approach                                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------------------- |
| Initial invoice rows                         | Server Component with a query under [Suspense](#6-streaming-and-loading-states).        |
| One read shared by several Server Components | [Request deduplication](#43-deduplicating-within-a-request).                            |
| Data safe to share across requests           | [`"use cache"`](#51-use-cache) with an explicit lifetime.                               |
| Session-dependent data                       | [Per-user data](#52-per-user-data).                                                     |
| Data required by a Client Component          | [Pass a promise](#71-promise--use).                                                     |
| Filters or pagination                        | [URL search parameters](#72-interactive-lists-and-forms-without-a-client-data-library). |
| Data fetched by an HTTP client on demand     | [Route Handler](#74-route-handlers).                                                    |

## 4. Reading on the server

### 4.1 Basics

Call the feature's query from a Server Component. The query authorizes through the DAL. The query calls `server.ts`, which passes the access token to `apiFetch` when the backend expects it. Parse the response with Zod and return only the fields the component needs.

Call the query directly from the Server Component. Calling an internal Route Handler adds a network round trip and requires a running server.

### 4.2 Parallel and sequential reads

Start independent reads before the first `await`. Use `Promise.all` when the results render together. Give independent UI regions separate boundaries so each can stream when ready. Start a dependent read after its input is available and stream it through a child boundary.

### 4.3 Deduplicating within a request

Identical `fetch` GET requests with the same URL and options can share one fetch during the React render. Wrap other reads in React's `cache`. Reuse the same query and stable arguments across components.

React's `cache` scopes are isolated across `"use cache"` boundaries. Resolve required values outside a cache boundary and pass safe values as arguments.

### 4.4 Request-time data

Read `cookies()`, `headers()`, and runtime `params` or `searchParams` in the component that needs them. Put that component under `<Suspense>`. Pass unresolved route parameters down when the outer page can render without them. A Client Component that uses `useSearchParams()` also needs a boundary when the route prerenders.

### 4.5 Errors in reads

Use `notFound()` when an invoice is missing. Let network failures, unexpected server responses, and schema mismatches reach an error boundary. Reserve empty results for successful reads with no matching rows.

When an upstream token is rejected, page flows can use the redirect policy to reach the expired-session flow. API flows throw and return JSON. A page that already started streaming can show an error boundary while keeping its original response status.

## 5. Caching

### 5.1 `"use cache"`

Use `"use cache"` on an async helper when callers can reuse its result across requests. Set `cacheLife` for the freshness budget. Add a `cacheTag` when a writer needs to invalidate it. Shared cache scopes take serializable arguments and cannot read runtime cookies or headers. Keep tokens, email addresses, and other secrets out of cache keys and tags.

### 5.2 Per-user data

Keep authenticated invoice reads fresh per request. Reuse the result during one render with React's `cache`. The DAL's `getSession` uses `"use cache: private"` for session-aware rendering.

If a resource needs a longer lifetime, document who can see it, its freshness budget, and how each writer invalidates it. Use a private cache scope for request-derived values. A shared cache keyed by a safe identity value requires authorization before the cached call and a backend read that works without a user token in the key.

### 5.3 `"use cache: remote"`

Consider a remote cache handler when several server instances need the same high-hit-rate entries. Account for the remote lookup cost. Use keys with a limited set of safe values. Keep remote and private cache scopes separate.

<a name="54-what-not-to-use"></a>

### 5.4 Cache Components configuration

Use the cache directives and `cacheLife` for new Cache Components code. Check the migration guide before carrying over `unstable_cache`, fetch-level revalidation, or legacy segment settings such as `dynamic` and `fetchCache`.

## 6. Streaming and loading states

Render the title and other static content in the shell. Put each independently useful server read under a nearby `<Suspense>` boundary. Match each fallback to the size of the final content. A segment's `loading.tsx` covers its page and children. The segment layout needs its own boundary for runtime work.

## 7. Client-side data

### 7.1 Promise + `use()`

Create the invoice promise in a Server Component and pass it to the client subtree that needs it. Read the promise with React's `use()` inside the boundary. Send a minimal record. Keep the session and its token on the server.

### 7.2 Interactive lists and forms without a client data library

Put invoice status filters, search terms, and pagination in `searchParams`. Use a GET form or localized links to update the URL. Parse the values inside the boundary and send them to the query. Keep pending form state in `useActionState` or `useFormStatus` as appropriate.

### 7.3 When a client data library would be justified

Add a browser data cache when the feature needs shared subscriptions, focus revalidation, or polling that a server render cannot meet. Keep its provider near its callers. Have the fetcher call an authorized Route Handler. A Server Action is a mutation endpoint.

### 7.4 Route Handlers

Use Route Handlers for webhooks, auth callbacks, and data requested over HTTP by the browser. Authenticate and validate each caller. Apply rate limits where the endpoint needs them.

For `/api` routes, call `requireApiPermission` and handle errors with `respondError`. Thread `onUnauthorized: "throw"` through the backend call where it uses `apiFetch` or `apiResponse`. Send a JSON `401` for a missing or rejected session and a JSON `403` for a denied permission. Reserve `onUnauthorized: "redirect"` for page flows. Log internal API addresses on the server and return a generic message for an internal failure.

## 8. Mutations

### 8.1 Server Actions

1. Check `invoices:write` and confirm access to the target invoice.
2. Read the named fields from `FormData` and parse them with Zod.
3. Write through `server.ts`. Use `isExpectedDataError` and `errorCode` to map known failures to form results. Throw unexpected failures.
4. Refresh the affected data. Redirect after the `try` block if the flow navigates.

### 8.2 Refreshing data after a write

| Call                                | Use                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| `refresh()`                         | Re-render the current route after a Server Action when the affected reads are fresh per request. |
| `updateTag(tag)`                    | Expire a tagged value immediately from a Server Action so the next read waits for fresh data.    |
| `revalidateTag(tag, "max")`         | Mark a cached value stale and revalidate it after the next read.                                 |
| `revalidateTag(tag, { expire: 0 })` | Expire a tagged value immediately from a Route Handler such as a webhook.                        |
| `revalidatePath(path)`              | Invalidate reads for a path when the route is the appropriate unit.                              |

Call invalidation before a redirect. The single-argument form of `revalidateTag` is deprecated.

### 8.3 Pending and optimistic UI

Use `useActionState` for the result and pending state of a form. Use `useFormStatus` for a submit button inside the form. Use `useOptimistic` within an Action or transition to show a temporary result until fresh server props arrive.

## 9. Navigation and prefetching (optimization)

Start with the default localized `Link`. Under Partial Prefetching, the default link can prefetch a route shell ahead of dynamic content. Use `prefetch={true}` on individual links when testing shows a benefit. Measure request volume when a listing contains many links. Keep rendering free of writes so prefetching has no side effects. See [instant navigation tests](advanced-patterns.md#1-instant-navigation-and-regression-testing).

## 10. Checklist

- [ ] Request-time reads have sized fallbacks.
- [ ] Queries authorize and parse backend data.
- [ ] Cache scopes have a lifetime and an invalidation plan. Keys and tags contain no credentials.
- [ ] Each action checks permission, validates, and refreshes after a successful write.
- [ ] API failures preserve JSON and the applicable HTTP status.

## 11. Sources

Use the docs shipped in the app's installed Next.js package under `node_modules/next/dist/docs/app/`. Read `getting-started/caching.md`, `getting-started/fetching-data.md`, and `guides/authentication-with-cache-components.md` for the caching model and session patterns.
