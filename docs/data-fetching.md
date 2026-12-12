---
title: Data fetching and caching
description: How the dashboard reads, caches and writes data.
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

Uncached or runtime work outside `<Suspense>` makes a blocking route. The dev overlay and `next build` report it. `<Suspense>` alone does not make synchronous work dynamic.

`Math.random()`, `Date.now()`, `new Date()`, and `crypto.randomUUID()` need an explicit choice. Cache the value with `"use cache"`, or call `await io()` from `next/cache` first so the value is produced per request. Prefer `io()` to `connection()`. `connection()` waits for a real request and also blocks prefetches. `io()` resolves immediately inside cache scopes and at request time, and suspends only while prerendering. Call it late and behind `<Suspense>`, because everything after an `io()` outside a cache scope stays out of the App Shell.

`apiResponse` in `lib/http.ts` is the working example. It awaits `io()` before it calls `fetch`, because `fetch` reads the clock:

```ts
// lib/http.ts
export async function apiResponse(
  path: string,
  { token, ...options }: ApiFetchOptions = {}
) {
  // fetch reads the clock: run it at request time, never while prerendering. Resolves at once inside cache scopes.
  await io()
  const url = apiUrl(env.API_BASE_URL, path)
  // ...
}
```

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

The layers call down in one direction:

```
app/**/page.tsx, layout.tsx         compose only
  └─ features/invoices/queries.ts   authorize with lib/dal, then read
       └─ features/invoices/server.ts   "server-only" I/O, parses with Zod
            └─ lib/http.ts              apiFetch: JSON, or throws ApiError
features/invoices/actions.ts        "use server": authorize, parse, write, refresh
features/invoices/schemas.ts        Zod schemas and types, safe on client and server
```

This is the data access layer pattern from the Next.js data security guide. Only the DAL and `lib/env.ts` read secrets, and only `server.ts` files import `lib/http.ts`. Lint rules enforce the boundaries. Features never import `app/` or each other, and components never import `lib/dal`, `lib/http`, `server.ts`, or `queries.ts`. See [project structure](project-structure.md) for the full rules and [dashboard infrastructure](../apps/dashboard/lib/README.md) for file ownership.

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

The app ships no client data library. Reads happen in Server Components, writes happen in Server Actions, and the client adds only pending and optimistic state. Pick one approach per piece of data. Do not render the same data from a Server Component and from a client fetch.

## 4. Reading on the server

### 4.1 Basics

Call the feature's query from a Server Component. The query authorizes through the DAL. The query calls `server.ts`, which passes the access token to `apiFetch` when the backend expects it. Parse the response with Zod and return only the fields the component needs.

`server.ts` is the only place that talks to the backend:

```ts
// features/invoices/server.ts
import "server-only"

/** A failed request throws: an outage must not look like an empty list. */
export async function fetchInvoices(
  token: string,
  { status, ...options }: Options & { status?: InvoiceStatus } = {}
) {
  const query = status ? `?${new URLSearchParams({ status })}` : ""
  return InvoicesSchema.parse(
    await apiFetch(`/invoices${query}`, { token, ...options })
  )
}
```

The query authorizes first, then calls `server.ts`. React's `cache` joins callers within one render:

```ts
// features/invoices/queries.ts
/** Authorized read. Fresh on every request; `cache` only joins callers within one render. */
export const getInvoices = cache(async (status?: InvoiceStatus) => {
  const session = await requirePermission("invoices:read")
  return fetchInvoices(session.accessToken, { status })
})
```

`apiFetch` follows these rules:

- It resolves with parsed JSON or throws `ApiError`. A failed read never becomes `[]` or `null`.
- It gives up after `timeoutMs`, 10 seconds by default. An unreachable backend throws `ApiError(503)`, and the internal address stays in the server log.
- A `401` on a request that carried a token ends the session. A render redirects to `/auth/expired`, a Route Handler that clears the session, because a render cannot delete cookies. A Server Action signs out and redirects to sign-in directly, because an action can only soft-navigate to a page. Both paths live in `endRejectedSession`.
- A Route Handler under `/api` passes `onUnauthorized: "throw"`, so a `401` throws `ApiError` and the handler answers in JSON.

Call the query directly from the Server Component. Calling an internal Route Handler adds a network round trip, and at build time no server runs.

### 4.2 Parallel and sequential reads

Two `await` calls in a row run one after the other. Start independent reads before the first `await`. Use `Promise.all` when the results render together, or `Promise.allSettled` when one read may fail alone:

```ts
const [invoices, customers] = await Promise.all([
  getInvoices(status),
  getCustomers(),
])
```

`getCustomers` is a placeholder name. The repo has no customers feature.

Better, put independent reads in sibling components with their own `<Suspense>` boundaries, so each streams when ready. A read that needs another read's result is sequential by nature. Render it in a child behind a boundary so the first result can paint. The layout and the page of one route already render in parallel.

Each sequential `await` that reaches the network costs a round trip. Count them per page. Carry a value that most reads need first, such as the user's roles, in the session so no read waits for it.

To preload, call a read without `await` early, then call it again where it renders. The second call reuses the first when the read is deduplicated:

```ts
void getInvoices(status) // start now; the component below awaits the same call
```

### 4.3 Deduplicating within a request

Identical `fetch` GET requests with the same URL and options share one fetch during a render. This does not apply in Route Handlers. Wrap other reads in React's `cache`. Its scope is one request, and nothing is shared across requests. Reuse the same query and stable arguments across components.

`verifySession`, `requirePermission`, and `getInvoices` are all wrapped in `cache`. A page, a layout, and a table that each call `requirePermission("invoices:read")` share one check.

React's `cache` does not cross into a `"use cache"` scope. Each cache scope has its own isolated `cache`. That is why `getSession` in `lib/dal.ts` uses `"use cache: private"`: every query's private scope joins one session read per request. Resolve required values outside a cache boundary and pass safe values as arguments.

### 4.4 Request-time data

Read `cookies()`, `headers()`, and runtime `params` or `searchParams` in the component that needs them. Put that component under `<Suspense>`. Do not `await` them at the top of a layout or page. That pulls everything below out of the static shell. Pass the unresolved promise down when the outer page can render without it.

The invoices page does this. The title and the button render in the shell, and only `InvoiceList` waits for the query string:

```tsx
// app/[locale]/(dashboard)/invoices/page.tsx
export default async function InvoicesPage({
  searchParams,
}: PageProps<"/[locale]/invoices">) {
  const t = await getTranslations("invoices")
  return (
    <div className="grid gap-4">
      {/* title and "New invoice" link: static shell */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <InvoiceList searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function InvoiceList({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/invoices">["searchParams"]
}) {
  const status = parseStatusFilter((await searchParams).status)
  const invoices = await getInvoices(status)
  return (
    <>
      <InvoiceFilter active={status} />
      <InvoiceTable invoices={invoices} />
    </>
  )
}
```

`getTranslations` is safe above the boundary because the locale comes from the route. A Client Component that calls `useSearchParams()` also needs a boundary when the route prerenders. `usePathname()` and `useParams()` need one under dynamic segments.

### 4.5 Errors in reads

| Case                                     | Do                                                                      |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| The resource does not exist              | Call `notFound()`. It renders `not-found.tsx`.                          |
| Network failure, 5xx, or schema mismatch | Let it throw. The nearest `error.tsx` renders and its retry re-fetches. |
| A failure that concerns one component    | Wrap that component in a `catchError` boundary from `next/error`.       |
| The session is gone                      | `verifySession()` and `apiFetch` redirect to `/auth/expired`.           |
| A successful read with no rows           | Render an empty state. Never use it to hide a failure.                  |

Once streaming has started, the response status is already `200`. A `notFound()` or `redirect()` inside a streamed boundary becomes a `noindex` meta tag or a client redirect. Run checks that must set a real status before any `<Suspense>`, or in `proxy.ts`.

`app/[locale]/error.tsx` and `app/global-error.tsx` catch what a read throws. `app/[locale]/forbidden.tsx` renders when `requirePermission` calls `forbidden()`. That function needs `experimental.authInterrupts`, which `next.config.ts` enables.

## 5. Caching

### 5.1 `"use cache"`

Use `"use cache"` on an async helper when callers can reuse its result across requests. Put it on the data function, not on the page, unless the whole UI is reusable. The dashboard has no shared cached read today, because every invoice read needs the caller's token. This sketch shows the shape for data that is the same for everyone:

```ts
// features/invoices/queries.ts (pattern; not in the repo)
import { cacheLife, cacheTag } from "next/cache"

export async function getCurrencies() {
  "use cache"
  cacheLife("hours")
  cacheTag("currencies")
  return fetchCurrencies()
}
```

Rules for a shared cache scope:

- Always call `cacheLife`, once per invocation. Without it the `default` profile applies, and nested caches change the outer lifetime silently. A short-lived inner cache without an explicit outer `cacheLife` fails the prerender.
- The cache key is the build id, the function id, the serialized arguments, and captured closure variables. Keys and `cacheTag` values are stored in plain text. Never pass tokens, email addresses, or other secrets as arguments or tags. Use stable ids.
- Arguments and return values must be serializable. No class instances, functions, or `URL` objects. JSX can be returned, and `children` and Server Actions can pass through unread.
- The scope cannot read `cookies()`, `headers()`, or `searchParams`, directly or through a helper. On a dynamic route this can pass `next build` and fail at runtime. Read outside the scope and pass the value in.
- Passing a promise of runtime data into a cache scope hangs the build until the build timeout (about 54 seconds). Await outside and pass the value.
- `"use cache"` at the top of a file caches every export. All of them must be async.

The built-in `cacheLife` profiles:

| Profile   | `stale` (browser) | `revalidate` (server) | `expire` (server) |
| --------- | ----------------- | --------------------- | ----------------- |
| `default` | 5 minutes         | 15 minutes            | never             |
| `seconds` | 30 seconds        | 1 second              | 1 minute          |
| `minutes` | 5 minutes         | 1 minute              | 1 hour            |
| `hours`   | 5 minutes         | 1 hour                | 1 day             |
| `days`    | 5 minutes         | 1 day                 | 1 week            |
| `weeks`   | 5 minutes         | 1 week                | 30 days           |
| `max`     | 5 minutes         | 30 days               | 1 year            |

A short lifetime changes where the result renders. A `revalidate` of `0` or an `expire` under 5 minutes excludes the result from prerenders, so it becomes a dynamic hole that needs `<Suspense>`. A `stale` under 30 seconds excludes it from prerenders and prefetches. A `stale` from 30 seconds to 5 minutes prerenders but stays out of the App Shell. Define custom profiles under `cacheLife` in `next.config.ts`. For data that changes only on writes, use `cacheLife("max")` and a tag that the mutation invalidates.

The server store is an in-memory LRU cache per instance, 50 MB by default (`cacheMaxMemorySize`). It persists across requests on a long-running server and rarely survives between requests on serverless. Entries never survive a deploy, because the build id is part of the key. The browser keeps results for `stale`, at least 30 seconds.

### 5.2 Per-user data

Keep authenticated invoice reads fresh per request. `getInvoices` is not cached across requests. The backend can change without a dashboard action, and a retained cache needs invalidation for every writer and an explicit freshness budget. Reuse the result during one render with React's `cache`. Actions call `refresh()`, which re-renders the current route without expiring server cache entries.

The DAL's `getSession` is the one cached per-user read. It uses `"use cache: private"`:

```ts
// lib/dal.ts
export async function getSession(): Promise<Session | null> {
  "use cache: private"
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 })
  const provider = await getAuthProvider()
  return provider.getSession()
}
```

A private scope reuses matching calls within one production request and can keep the result in the browser. It may read `cookies()`, `headers()`, and `searchParams`. The server never stores it across production requests.

If a resource needs a longer lifetime, document who can see it, its freshness budget, and how each writer invalidates it. Then choose one of two options:

1. Extract and pass. The exported getter resolves the user, then calls an unexported `"use cache"` function with the user id. No caller can ask for another user's data. This works only when the cached function can load the data without the user's token, for example from a database or with a service credential. A token argument would become part of the key. The invoice backend needs the bearer token on every call, so the dashboard does not use this option.

   ```ts
   export async function getNotes() {
     const { userId } = await verifySession()
     return getNotesByUser(userId) // unexported, "use cache", cacheTag(`notes:${userId}`)
   }
   ```

   `getNotes` is a placeholder name. `Session` carries `userId`, `accessToken`, `roles`, `name`, and `email`. See [authentication](authentication.md).

2. `"use cache: private"` on the read itself, as `getSession` does. Keep `stale` at 30 seconds or more for per-link prefetch, and at 5 minutes or more to appear in the App Shell. `connection()` is not allowed inside. `io()` is allowed and resolves immediately. The scope runs at request time, so its caller still needs `<Suspense>`.

### 5.3 `"use cache: remote"`

Consider a remote cache handler when several server instances need the same high-hit-rate entries. The handler is configured under `cacheHandlers.remote` in `next.config.ts`, and this repo does not configure one. A remote lookup costs a network round trip, so the directive pays off only for request-time content with a high hit rate, such as rate-limited or slow upstreams. Key on low-cardinality values such as a category or a language, never on user ids. A remote scope cannot nest with a private scope in either direction.

<a name="54-what-not-to-use"></a>

### 5.4 Cache Components configuration

Use the cache directives and `cacheLife` for new Cache Components code. `fetch(..., { cache, next: { revalidate, tags } })`, `unstable_cache`, and `unstable_noStore` belong to the previous caching model. So do the segment settings `dynamic`, `revalidate`, `fetchCache`, and `dynamicParams`. Check the migration guide before you carry any of them over. The only reason to reach for `unstable_cache` or the fetch cache is data that must survive a deploy.

## 6. Streaming and loading states

`<Suspense>` is the unit of streaming. Everything outside it is in the shell. Each boundary resolves independently and is also a unit of selective hydration.

- Render the title and other static content in the shell. Put each independently useful server read under a nearby boundary.
- Sibling boundaries reveal independently. Nested boundaries reveal in stages. Nesting changes the reveal order, not the request order.
- Match each fallback to the size of the final content to avoid layout shift. Keep the largest contentful paint element, such as the main heading, outside boundaries. An empty fallback is fine only when the resolved UI has no footprint.
- Do not add boundaries you do not need. On a slow network React can show any boundary's fallback.
- A segment's `loading.tsx` wraps the whole page in one boundary and is prefetched as the instant fallback. It does not cover the `layout.tsx` of its own segment. A layout needs its own `<Suspense>` for runtime work.

`app/[locale]/(dashboard)/loading.tsx` is the fallback for dashboard pages. It renders a heading skeleton and a table skeleton inside an `<output>` element, with a screen-reader label from the `errors.loading` message. The invoices page also wraps its list in its own sized skeleton, so the heading stays on screen while the list loads.

## 7. Client-side data

### 7.1 Promise + `use()`

Create the invoice promise in a Server Component and pass it to the client subtree that needs it. Read the promise with React's `use()` inside the boundary. Send a minimal record. Keep the session and its token on the server.

```tsx
// Server Component
const invoices = getInvoices(status) // not awaited
return (
  <Suspense fallback={<Skeleton className="h-64 w-full" />}>
    <InvoiceChart invoices={invoices} />
  </Suspense>
)
```

```tsx
// invoice-chart.tsx (pattern; not in the repo)
"use client"
import { use } from "react"

export function InvoiceChart({ invoices }: { invoices: Promise<Invoice[]> }) {
  const rows = use(invoices)
  // ...
}
```

No component in the dashboard needs this today, because `InvoiceTable` renders on the server. To share one promise with many Client Components, create it inside the boundary and put it in a context provider that the consumers read with `use()`. Props that cross the boundary must be serializable and minimal.

### 7.2 Interactive lists and forms without a client data library

Next.js guidance is that many apps need no client data library. Interaction comes from Server Functions, transitions, optimistic UI, and pending feedback. The invoice list is the model for a filtered list:

| Piece     | How                                                                                                         | File                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Read      | Fresh on the server. `cache` joins repeated calls in one render.                                            | `features/invoices/queries.ts`                                |
| Filter    | Localized `Link` elements that set `?status=`. The URL is the state, so a reload or a shared link keeps it. | `features/invoices/components/invoice-filter.tsx`             |
| URL input | `await searchParams` below `<Suspense>`. Parse it with Zod and fall back to a default.                      | `app/[locale]/(dashboard)/invoices/page.tsx`                  |
| Write     | `<form action>` with `useActionState`, then `refresh()`.                                                    | `features/invoices/actions.ts`, `components/invoice-form.tsx` |
| Pending   | `pending` from `useActionState` disables the submit button.                                                 | `features/invoices/components/invoice-form.tsx`               |

`parseStatusFilter` treats any unknown value as "all", so a hand-edited URL cannot break the page:

```ts
// features/invoices/schemas.ts
/** `?status=` of the list: anything but a known status means "all". */
export function parseStatusFilter(value: unknown): InvoiceStatus | undefined {
  const parsed = InvoiceSchema.shape.status.safeParse(value)
  return parsed.success ? parsed.data : undefined
}
```

While a navigation to new search parameters is in flight, React keeps the old UI on screen, because navigations are transitions. This is the equivalent of a client library's "keep previous data". To show that a navigation is pending, use `useFormStatus` in a GET form or a `data-pending` attribute. The invoice filter uses links and has no pending hint.

Pagination follows the same pattern. Add `?page=` to the parsed input, pass it to the query, and render page links with `Link`. Do not add client state for it.

### 7.3 When a client data library would be justified

The dashboard installs none. For live data, try a small Client Component that calls `router.refresh()` on a timer first. It re-renders the route's Server Components and keeps client state. It clears the client cache of the route but does not expire server `"use cache"` entries, so give those reads a short `cacheLife`. The repo has no such component yet.

Add a library only for a concrete need that this cannot meet: a browser cache shared by several components with background revalidation, such as polling, focus or reconnect refetch, or infinite scroll. Then follow these rules:

- Choose SWR first. It is smaller, and the Next.js docs describe its Cache Components pattern. Choose TanStack Query only if SWR's mutation or pagination support is not enough.
- Never write the raw `useEffect` plus `fetch` version. It has no deduplication and no cancellation.
- The fetcher calls a Route Handler such as `/api/invoices`, never a Server Action. Actions run one at a time.
- Mount the provider in the nearest layout that needs it, not in the root. Keep client queries behind `<Suspense>`.
- Record the need in this page before you add the dependency.

### 7.4 Route Handlers

A `route.ts` file is a public HTTP endpoint. Authenticate and validate each caller, and apply rate limits where the endpoint needs them. Use Route Handlers for webhooks, auth callbacks, and data requested over HTTP by the browser. Do not use them for page reads. Server Components call `queries.ts` directly.

For `/api` routes, call `requireApiPermission` and handle errors with `respondError`. Thread `onUnauthorized: "throw"` through the backend call. Send a JSON `401` for a missing or rejected session and a JSON `403` for a denied permission. Reserve `onUnauthorized: "redirect"` for page flows. Log internal API addresses on the server and return a generic message for an internal failure.

```ts
// app/api/invoices/route.ts
/** Failures answer in JSON (`onUnauthorized: "throw"`): a `fetch()` cannot follow a redirect to a page. */
export async function GET(request: NextRequest) {
  const auth = await requireApiPermission("invoices:read")
  if (auth instanceof Response) return auth
  try {
    const status = parseStatusFilter(request.nextUrl.searchParams.get("status"))
    return Response.json(
      await fetchInvoices(auth.accessToken, { status, onUnauthorized: "throw" })
    )
  } catch (error) {
    return respondError(error)
  }
}
```

`respondError` maps `ApiError` to `{ code, detail }`. It returns `401` as `unauthorized`, `403` as `forbidden`, any other backend `4xx` as `request_failed`, and everything else as a generic `500` `internal_error`. The `POST` handler validates the body with `CreateInvoiceSchema` and answers `400` with code `invalid` before it calls the backend.

`proxy.ts` also runs on `/api/`, so a handler that reads the session gets the same token refresh as a page request. It skips locale routing there, and each handler still authorizes with the DAL.

With Cache Components, a `GET` handler prerenders like a page unless it reads the request, reads uncached data, or calls `connection()`. `"use cache"` must go on a helper, not on the handler.

## 8. Mutations

### 8.1 Server Actions

Writes go through Server Actions in `features/<feature>/actions.ts`. An action is a public endpoint, so it authorizes before anything else:

```ts
// features/invoices/actions.ts
"use server"

export async function createInvoiceAction(
  _previous: ActionFailure | undefined,
  formData: FormData
): Promise<ActionFailure | undefined> {
  // A Server Action is a public endpoint: authorize before anything else.
  const session = await requirePermission("invoices:write")
  const parsed = parseCreateForm(formData)
  if (!parsed.success) return { ok: false, error: "invalid" }

  try {
    await postInvoice(session.accessToken, parsed.data)
  } catch (error) {
    if (!isExpectedDataError(error)) throw error
    return {
      ok: false,
      error: errorCode(error) === "duplicate_number" ? "duplicate" : "rejected",
    }
  }
  refresh()
  return redirect({ href: INVOICES_PATH, locale: await getLocale() })
}
```

The steps:

1. Check `invoices:write` and confirm access to the target invoice. Take ids from the client, but never trust data from it.
2. Read the named fields from `FormData` and parse them with Zod. `parseCreateForm` converts the decimal amount to whole cents.
3. Write through `server.ts`. Use `isExpectedDataError` and `errorCode` to map known failures to form results. Throw unexpected failures.
4. Refresh the affected data. Redirect after the `try` block if the flow navigates.

Rules for actions:

- Return expected failures, such as validation errors and backend `4xx` responses, as values and read them with `useActionState`. Throw unexpected failures to `error.tsx`. The value is a stable code, such as `duplicate`, that the form words in `messages/<locale>/invoices.json`.
- Never catch everything. `redirect()` and `notFound()` work by throwing, so a broad `catch` swallows them. Keep `redirect()` after the `try` and rethrow anything that is not an expected error.
- Return only what the UI renders. `ActionFailure` in `lib/action-result.ts` is `{ ok: false, error }`. An action that redirects on success returns only the failure.
- The auth actions classify errors through the provider, so they stay provider-agnostic. See [authentication](authentication.md).
- Next.js dispatches actions one at a time per client. Never use them to read data, and do not expect `Promise.all` to parallelize them.
- Next.js adds protections: POST only, an `Origin` check against the host (`serverActions.allowedOrigins`), a 1 MB body limit (`bodySizeLimit`), encrypted action ids, and removal of unused actions. Self-hosting on several instances needs a stable `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`. After a deploy, an old client can fail with "Failed to find Server Action", so offer a retry.
- To pass an extra argument, use `action.bind(null, id)`. It works without JavaScript, unlike a hidden input.
- The `FormData` an action receives also carries React's `$ACTION_*` fields, some with empty values. Read named fields, or skip keys that start with `$`, before you check that every field is non-empty.
- Do not mutate during render. No cookie writes or revalidation in Server Components.

### 8.2 Refreshing data after a write

| Call                                | Use                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| `refresh()`                         | Re-render the current route after a Server Action when the affected reads are fresh per request. |
| `updateTag(tag)`                    | Expire a tagged value immediately from a Server Action so the next read waits for fresh data.    |
| `revalidateTag(tag, "max")`         | Mark a cached value stale and revalidate it after the next read.                                 |
| `revalidateTag(tag, { expire: 0 })` | Expire a tagged value immediately from a Route Handler such as a webhook.                        |
| `revalidatePath(path)`              | Invalidate reads for a path when the route is the appropriate unit.                              |

Call invalidation before a redirect. The single-argument form of `revalidateTag` is deprecated. Prefer tags to paths.

`updateTag`, `revalidatePath`, `refresh`, and cookie writes in an action make the response carry the re-rendered route, so the UI updates in the same round trip. `revalidateTag(tag, "max")` does not. Any of them clears the browser router cache.

Name tags `<resource>` for a list, `<resource>:<id>` for one item, and `<resource>:<userId>` for per-user data. One call takes up to 128 tags of up to 256 characters each. The invoice action calls `refresh()`, because its reads are fresh per request and no cached entry holds invoices.

### 8.3 Pending and optimistic UI

`InvoiceForm` shows the form pattern. `useActionState` returns the last result, the form action, and the pending flag:

```tsx
// features/invoices/components/invoice-form.tsx
const [state, formAction, pending] = useActionState(action, undefined)

return (
  <form action={formAction} className="grid max-w-md gap-4">
    {/* fields */}
    {state && (
      <p role="alert" className="text-sm text-destructive">
        {t(`errors.${isKnown(state.error) ? state.error : "rejected"}`)}
      </p>
    )}
    <Button type="submit" disabled={pending}>
      {t("submit")}
    </Button>
  </form>
)
```

- Use `useFormStatus` in a child button when the button lives in its own component.
- Use `useOptimistic` with `startTransition` to show a result before the server answers. It reverts when the transition ends and fresh props arrive. A state update after an `await` inside a transition needs its own `startTransition`.
- A `data-pending` attribute lets ancestors style pending work with CSS.
- With Cache Components, routes stay mounted under React `<Activity>`. Form values and `useActionState` results persist when the user navigates back. Reset them explicitly where that is wrong.

## 9. Navigation and prefetching (optimization)

This section is a summary. Tuning is a separate task.

- Start with the default localized `Link` from `@/i18n/navigation`. With `partialPrefetching`, a default link prefetches the route's App Shell: static content, cached content, and session data from `cookies()` and `headers()`, cached per session in the browser.
- Content that depends on `params` or `searchParams` streams after the click. Set `prefetch={true}` on a single link only when a failing instant test or a measured cost shows the destination needs URL data. A target that reads `searchParams` costs one uncacheable runtime render per visible link, so do not set it on a grid of links to listings.
- `await prefetch()` and `await navigation()` from `next/cache` defer a subtree to the per-link prefetch or to the navigation. `connection()` excludes work from every prefetch.
- Prefetches run layouts and pages. Keep rendering free of writes and analytics so prefetching has no side effects.
- Read `params` inside `<Suspense>` with a sized fallback in dynamic segments. If the page awaits `params` at the top, the shell is empty and a locked navigation never commits.
- In development, Next.js validates every page load and client navigation for instant UI. `export const instant = false` opts a segment out.

See [instant navigation tests](advanced-patterns.md#1-instant-navigation-and-regression-testing).

## 10. Checklist

- [ ] Request-time reads have sized fallbacks.
- [ ] Queries authorize and parse backend data.
- [ ] Cache scopes have a lifetime and an invalidation plan. Keys and tags contain no credentials.
- [ ] Each action checks permission, validates, and refreshes after a successful write.
- [ ] API failures preserve JSON and the applicable HTTP status.

## 11. Sources

Use the docs shipped in the app's installed Next.js package under `node_modules/next/dist/docs/app/`. Read `getting-started/caching.md`, `getting-started/fetching-data.md`, and `guides/authentication-with-cache-components.md` for the caching model and session patterns.
