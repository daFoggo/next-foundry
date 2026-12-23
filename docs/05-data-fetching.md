---
title: Data fetching and caching
description: How the dashboard reads, caches and writes data.
---

# Data fetching, caching and mutation

The dashboard exposes an application programming interface (API) at `/api/invoices`. Start with [the Route Handlers](#74-route-handlers) to trace a real read or write. Paths below start at `apps/dashboard/`.

> The invoice page, query, form, action, and translation keys are proposed examples. The dashboard includes the invoice schemas and backend calls. It has no invoice screen.

For a new page, read data in a Server Component and submit changes through a Server Action. Check permissions in the data access layer (DAL) before each operation. See [authentication](07-authentication.md) for session handling.

## 1. Mental model

With Cache Components, a route can send its static shell while runtime content streams. Choose how each read should run.

| Work                                                     | Placement                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------- |
| Static markup or shared data with a cache lifetime       | Render in the shell when the read qualifies for prerendering. |
| Fresh data or request values                             | Read inside an async child under `<Suspense>`.                |
| The same authorized query called twice during one render | Wrap the query in React's `cache`.                            |

Keep request data under a nearby `<Suspense>` boundary. The development overlay and production build can report a read that blocks the shell.

For clock or random values, decide when the value should change. Use `"use cache"` for a reusable value. For a fresh value, call `await io()` from `next/cache` inside the boundary before reading the clock or generating the value.

In `lib/http.ts`, `apiResponse` calls `io()` before `fetch`. Outside a cache scope, this defers work during prerendering. Inside a cache scope, `io()` resolves immediately. Use `connection()` only for work that must also skip prefetching.

## 2. Where code lives

The dashboard splits the API across these files.

| Location                          | Responsibility                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| `app/`                            | Call queries and compose components and fallbacks.                                  |
| `features/invoices/schemas.ts`    | Validate API input and the invoice record returned by the backend.                  |
| `features/invoices/server.ts`     | Perform server-only backend requests and parse the result.                          |
| `lib/dal.ts`                      | Read sessions and enforce page, action, and API permissions.                        |
| `lib/http.ts`                     | Send requests via `apiFetch` and `apiResponse`. Backend failures throw `ApiError`.  |
| `lib/errors.ts`                   | Define `ApiError` and classify failures with `isExpectedDataError` and `errorCode`. |
| `lib/respond.ts`                  | Turn API failures into safe JSON via `respondError`.                                |
| `lib/action-result.ts`            | Share result types across Server Actions and forms.                                 |
| `lib/env.ts`, `lib/env.public.ts` | Validate server-only configuration and browser-safe configuration.                  |

Trace a request through `app/api/invoices/route.ts`. The handler checks permission, parses input, then calls `features/invoices/server.ts`. The feature calls `apiFetch` and validates the response with Zod.

For a page, put the permission check and read in `features/invoices/queries.ts`. Put form writes in `features/invoices/actions.ts`. Only feature `server.ts` files should import `lib/http.ts`. See [project structure](01-project-structure.md) and [dashboard infrastructure](../apps/dashboard/lib/README.md).

## 3. Choosing how to read data

Choose the approach that matches the caller.

| Need                                         | Approach                                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------------------- |
| Initial invoice rows                         | Server Component with a query under [Suspense](#6-streaming-and-loading-states).        |
| One read shared by several Server Components | [Request deduplication](#43-deduplicating-within-a-request).                            |
| Data safe to share across requests           | [`"use cache"`](#51-use-cache) with an explicit lifetime.                               |
| Session-dependent data                       | [Per-user data](#52-per-user-data).                                                     |
| Data required by a Client Component          | [Pass a promise](#71-promise--use).                                                     |
| Filters or pagination                        | [URL search parameters](#72-interactive-lists-and-forms-without-a-client-data-library). |
| Data fetched by an HTTP client on demand     | [Route Handler](#74-route-handlers).                                                    |

The dashboard has no client data library. Give each record one owner so a client fetch cannot overwrite fresh server output.

## 4. Reading on the server

### 4.1 Basics

Call the feature's query from a Server Component. The query authorizes through the DAL. The query calls `server.ts`, which passes the access token to `apiFetch` when the backend expects it. Parse the response with Zod and return only the fields the component needs.

The invoice feature already implements this backend call.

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

The query authorizes first, then calls `server.ts`. React's `cache` joins callers within one render.

```ts
// features/invoices/queries.ts
/** Authorized read. Fresh on every request; `cache` only joins callers within one render. */
export const getInvoices = cache(async (status?: InvoiceStatus) => {
  const session = await requirePermission("invoices:read")
  return fetchInvoices(session.accessToken, { status })
})
```

The caller controls how `apiFetch` handles a rejected session.

- `apiFetch` returns parsed JSON or `undefined` for an empty response. Invalid JSON raises `ApiError(502)`.
- `timeoutMs` is 10 seconds by default. `apiFetch` applies it to the whole request. `apiResponse` applies it until the response headers arrive, so a stream or a large file can take longer. Pass `signal` to cancel the body. For example, pass `request.signal` from a Route Handler.
- A timeout or an unreachable backend throws `ApiError(503)`, and the internal address stays in the server log.
- By default, a backend `401` for a token triggers `endRejectedSession`. A render redirects to `/auth/expired`, a Route Handler that clears the session, because a render cannot delete cookies. A Server Action signs out and redirects to sign-in directly, because an action can only soft-navigate to a page.
- A Route Handler under `/api` passes `onUnauthorized: "throw"`, so a `401` throws `ApiError` and the handler answers in JSON.

Call the query directly from the Server Component. Calling an internal Route Handler adds a network round trip, and at build time no server runs.

### 4.2 Parallel and sequential reads

Two `await` calls in a row run one after the other. Start independent reads before the first `await`. Use `Promise.all` when the results render together, or `Promise.allSettled` when one read may fail alone.

```ts
const [invoices, customers] = await Promise.all([
  getInvoices(status),
  getCustomers(),
])
```

`getCustomers` is a placeholder name. The repo has no customers feature.

Use sibling components with separate `<Suspense>` boundaries when each result can appear independently. If a read needs another result, start it in a child once that result arrives. Keep the first result visible.

### 4.3 Deduplicating within a request

Next.js can share identical `fetch` GET requests during a render, but it skips any request that has a `signal`. `apiFetch` always sets one for its timeout, so two calls send two requests. Wrap each query in React's `cache`. Its scope is one request, and nothing is shared across requests. Reuse the same query and stable arguments across components.

The DAL wraps `verifySession` and `requirePermission` in `cache`. The proposed `getInvoices` query uses the same pattern.

React's `cache` does not cross into a `"use cache"` scope. Each cache scope has its own isolated `cache`. That is why `getSession` in `lib/dal.ts` uses `"use cache: private"`: every query's private scope joins one session read per request. Resolve required values outside a cache boundary and pass safe values as arguments.

### 4.4 Request-time data

Read `cookies()`, `headers()`, and runtime `params` or `searchParams` in the component that needs them. Put that component under `<Suspense>`. Do not `await` them at the top of a layout or page. That pulls everything below out of the static shell. Pass the unresolved promise down when the outer page can render without it.

In this proposed page, the heading renders immediately. Only the list waits for the filter.

```tsx
// app/[locale]/(dashboard)/invoices/page.tsx
export default function InvoicesPage({
  searchParams,
}: PageProps<"/[locale]/invoices">) {
  const t = useTranslations("invoices")
  return (
    <div className="grid gap-4">
      <h1>{t("title")}</h1>
      <Suspense fallback={<div className="h-64" aria-busy="true" />}>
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

For a client filter that calls `useSearchParams()`, wrap the filter in a boundary too. The locale layout uses `generateStaticParams()` for the supported locales.

### 4.5 Errors in reads

Choose the response based on what failed.

| Case                                     | Do                                                                      |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| The resource does not exist              | Call `notFound()`. It renders `not-found.tsx`.                          |
| Network failure, 5xx, or schema mismatch | Let it throw. The nearest `error.tsx` renders and its retry re-fetches. |
| A failure that concerns one component    | Wrap that component in a `catchError` boundary from `next/error`.       |
| The session is gone                      | `verifySession()` and `apiFetch` redirect to `/auth/expired`.           |
| A successful read with no rows           | Render an empty state. Never use it to hide a failure.                  |

After streaming starts, the server cannot change the response status. A streamed `notFound()` adds a `noindex` tag. A streamed redirect sends the browser to the destination. If callers need a specific status, return it before streaming in a Route Handler.

`app/[locale]/error.tsx` and `app/global-error.tsx` catch what a read throws. `app/[locale]/forbidden.tsx` renders when `requirePermission` calls `forbidden()`. That function needs `experimental.authInterrupts`, which `next.config.ts` enables.

## 5. Caching

### 5.1 `"use cache"`

Use `"use cache"` on an async helper when callers can reuse its result across requests. Put it on the data function, not on the page, unless the whole UI is reusable. The dashboard has no shared cached read today, because every invoice read needs the caller's token. This sketch shows the shape for data that is the same for everyone.

```ts
// features/invoices/queries.ts (proposal)
import { cacheLife, cacheTag } from "next/cache"

export async function getCurrencies() {
  "use cache"
  cacheLife("hours")
  cacheTag("currencies")
  return fetchCurrencies()
}
```

Apply these rules to each shared cache scope.

- Always call `cacheLife`, once per invocation. Without it the `default` profile applies, and nested caches change the outer lifetime silently. A short-lived inner cache without an explicit outer `cacheLife` fails the prerender.
- The cache key is the build id, the function id, the serialized arguments, and captured closure variables. Keys and `cacheTag` values are stored in plain text. Never pass tokens, email addresses, or other secrets as arguments or tags. Use stable ids.
- Arguments and return values must be serializable. No class instances, functions, or `URL` objects. JSX can be returned, and `children` and Server Actions can pass through unread.
- The scope cannot read `cookies()`, `headers()`, or `searchParams`, directly or through a helper. On a dynamic route this can pass `next build` and fail at runtime. Read outside the scope and pass the value in.
- Resolve request values outside the scope. A pending request promise can stall the build.
- A cached read runs during `next build` when no request-time work comes before it. If the fetch fails there, an uncaught error fails the build. A caught error is worse to find: the static page keeps the fallback until it revalidates. When the build has no backend, call `await io()` before the cached function.
- `"use cache"` at the top of a file caches every export. All of them must be async.

Compare the built-in profiles in `app/api-reference/functions/cacheLife.md` under the installed Next.js docs.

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

The default server cache lives in memory on each instance. A new build changes the key. Plan for cache misses after a restart or deployment.

### 5.2 Per-user data

Keep authenticated invoice reads fresh per request. The backend can change independently of dashboard actions. Reuse the proposed query only during one render with React's `cache`. Call `refresh()` after a successful action to request fresh output.

The DAL's `getSession` is the one cached per-user read. It uses `"use cache: private"`.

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

Before caching a user-specific result, document who can read it, how long it may be stale, and how writers invalidate it.

- For a database read, verify the session first. Pass a safe user identifier to an unexported cached helper. Derive that identifier on the server.
- For a read that needs cookies, consider `"use cache: private"` inside a boundary. Never put a bearer token in a cache key.

### 5.3 `"use cache: remote"`

The dashboard has no `cacheHandlers.remote` configuration. Consider a remote cache for expensive reads shared across instances. Measure the extra network request against the time saved on cache hits. Use shared keys such as language or category. Keep remote and private scopes separate.

<a name="54-what-not-to-use"></a>

### 5.4 Cache Components configuration

Use the cache directives and `cacheLife` for new Cache Components code. `fetch(..., { cache, next: { revalidate, tags } })`, `unstable_cache`, and `unstable_noStore` belong to the previous caching model. So do the segment settings `dynamic`, `revalidate`, `fetchCache`, and `dynamicParams`. Check the migration guide before you carry any of them over.

## 6. Streaming and loading states

The home page in `app/[locale]/(dashboard)/page.tsx` renders its heading outside the boundary. `SessionCheck` calls `verifySession()` inside it. A null fallback works because the check renders nothing. Each protected read still checks permission.

Keep static content visible. Match a list fallback to the space the rows need. Use sibling boundaries for independent results and nested boundaries for results that appear in stages.

> Never add `loading.tsx` or wrap the whole page in a loading boundary.

## 7. Client-side data

### 7.1 Promise + `use()`

Create the invoice promise in a Server Component and pass it to the client subtree that needs it. Read the promise with React's `use()` inside the boundary. Send a minimal record. Keep the session and its token on the server.

```tsx
// Server Component
const invoices = getInvoices(status) // not awaited
return (
  <Suspense fallback={<div className="h-64" aria-busy="true" />}>
    <InvoiceChart invoices={invoices} />
  </Suspense>
)
```

```tsx
// invoice-chart.tsx (proposal)
"use client"
import { use } from "react"

export function InvoiceChart({ invoices }: { invoices: Promise<Invoice[]> }) {
  const rows = use(invoices)
  // ...
}
```

For several consumers, pass the same promise through a provider. Only send fields that every consumer may read.

### 7.2 Interactive lists and forms without a client data library

In a proposed invoice list, use localized links to set `?status=paid`. The existing API uses `parseStatusFilter` to interpret a missing or unknown status as all invoices.

```ts
// features/invoices/schemas.ts
/** `?status=` of the list: anything but a known status means "all". */
export function parseStatusFilter(value: unknown): InvoiceStatus | undefined {
  const parsed = InvoiceSchema.shape.status.safeParse(value)
  return parsed.success ? parsed.data : undefined
}
```

React may keep the previous results visible during navigation. Use the same URL pattern for pagination. Validate the page number before starting the query.

### 7.3 When a client data library would be justified

For occasional updates, call `router.refresh()` in a Client Component. This preserves client state but leaves server cache entries intact. Invalidate stale entries where the write occurs.

Consider SWR or TanStack Query if several components need background polling, reconnect handling, or infinite scrolling. Fetch through a Route Handler and mount the provider near its consumers.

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

For a new form, put the action in `features/<feature>/actions.ts`. Treat every action as a public endpoint. This example assumes a new `parseCreateForm` helper and an invoice route.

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

Complete these steps in order.

1. Check `invoices:write` and confirm access to the target invoice. Take ids from the client, but never trust data from it.
2. Read the named fields from `FormData` and parse them with Zod. `parseCreateForm` converts the decimal amount to whole cents.
3. Write through `server.ts`. Use `isExpectedDataError` and `errorCode` to map known failures to form results. Throw unexpected failures.
4. Refresh the affected data. Redirect after the `try` block if the flow navigates.

Return an `ActionFailure` for expected errors. Translate the code in the form. Keep `redirect()` outside the catch block because Next.js implements redirects by throwing. The existing sign-in actions use provider-specific error handling. See [authentication](07-authentication.md).

Read named form fields to exclude React's `$ACTION_*` metadata. Validate identifiers even when you pass them with `action.bind(null, id)`. Keep writes out of render functions.

Next.js checks the request origin and limits action bodies to 1 MB by default. When several instances serve one deployment, use the same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` at build time.

### 8.2 Refreshing data after a write

| Call                                | Use                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| `refresh()`                         | Re-render the current route after a Server Action when the affected reads are fresh per request. |
| `updateTag(tag)`                    | Expire a tagged value immediately from a Server Action so the next read waits for fresh data.    |
| `revalidateTag(tag, "max")`         | Mark a cached value stale and revalidate it after the next read.                                 |
| `revalidateTag(tag, { expire: 0 })` | Expire a tagged value immediately from a Route Handler such as a webhook.                        |
| `revalidatePath(path)`              | Invalidate reads for a path when the route is the appropriate unit.                              |

Call invalidation before a redirect. The single-argument form of `revalidateTag` is deprecated. Prefer tags to paths.

Use a list tag such as `invoices` and distinct item tags such as `invoice:<id>`. Keep credentials out of tags. In the proposed action, `refresh()` suffices because the query reads fresh data each time.

### 8.3 Pending and optimistic UI

In the proposed form, `useActionState` returns the last result, the submit action, and the pending flag.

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

Start with `Link` from `@/i18n/navigation`. Partial Prefetching fetches the route shell by default. Let content that needs URL parameters stream after the click.

Set `prefetch={true}` for individual links only when a test shows a need. A grid of links to filtered lists can trigger a separate render for each URL. Keep writes and analytics out of renders because prefetches can run page code.

See [instant navigation tests](12-advanced-patterns.md#1-instant-navigation-and-regression-testing).

## 10. Checklist

- [ ] Each request-time read has a local boundary. Its fallback reserves space when the result occupies space.
- [ ] Queries authorize and parse backend data.
- [ ] Cache scopes have a lifetime and an invalidation plan. Keys and tags contain no credentials.
- [ ] Each action checks permission, validates, and refreshes after a successful write.
- [ ] API failures preserve JSON and the applicable HTTP status.

## 11. Sources

Use the docs shipped in the app's installed Next.js package under `node_modules/next/dist/docs/app/`. Read `getting-started/caching.md`, `getting-started/fetching-data.md`, and `guides/authentication-with-cache-components.md` for the caching model and session patterns.
