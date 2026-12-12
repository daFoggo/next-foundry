---
title: Advanced patterns
description: Large uploads, streaming, telemetry and instant-navigation tests.
---

# Advanced data fetching and production patterns

Apply these patterns when a feature needs them. The examples extend the invoice feature. See [data fetching](data-fetching.md) for ordinary reads and writes and [authentication](authentication.md) for sessions and permissions.

Only section 4.2 ships in the repo today, as `apps/dashboard/instrumentation.ts`. The other sections describe patterns. Code labeled "pattern; not in the repo" is a sketch with placeholder names.

<a name="1-instant-navigation--regression-testing-nextplaywright"></a>

## 1. Instant navigation and regression testing

### 1.1 Mental model

With Cache Components and Partial Prefetching, a client navigation should show the App Shell and the fallback UI at once, while dynamic segments stream in. A default `<Link>` prefetches only the App Shell of its route. Under `instant()`, a default link is limited to that shell. It ignores the per-URL page prefetch, even when the browser already holds one.

Content that depends on `params` or `searchParams` therefore reaches the screen only if the link sets `prefetch={true}`. For a listing that reads `searchParams`, such as `/invoices?status=paid`, that is one uncacheable runtime render per link. For a statically prerendered page, it is a cacheable static response.

Two mistakes block a route:

- A page in a dynamic segment awaits `params` outside `<Suspense>`. The shell is empty, so under the lock the navigation does not commit. Read `params` inside a boundary with a sized fallback.
- A layout or page awaits `cookies()`, `searchParams`, or uncached I/O at the top level. Everything below it leaves the shell.

`@next/playwright` provides `instant()` to lock this behavior in end-to-end tests. Without a test, a later edit can make a route blocking and no check fails.

### 1.2 Setup

The repo has part of the setup and not the rest:

| Piece                                                                               | State                                                    |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `experimental.exposeTestingApiInProductionBuild` in `apps/dashboard/next.config.ts` | Present. It follows `EXPOSE_TESTING_API === "1"`.        |
| `EXPOSE_TESTING_API` in `turbo.json` `globalPassThroughEnv`                         | Present. Turborepo passes it through without hashing it. |
| Playwright config, mock API, and `e2e/smoke.spec.ts`                                | Present. See `apps/dashboard/playwright.config.ts`.      |
| `@next/playwright` dependency and an instant spec                                   | Not installed. Add them with the first instant test.     |

The next config reads the flag, and the shipped test build only exists when you set it:

```ts
// apps/dashboard/next.config.ts
experimental: {
  // Ships the instant() testing API only in a dedicated test build (EXPOSE_TESTING_API=1); never set in deploys.
  exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1",
},
```

Without the flag, a production build has no testing API and `instant()` locks nothing. Every test then passes without proving anything.

To add the helper, install it in the dashboard and keep it on the same version as Next.js:

```bash
pnpm --filter dashboard add -D -E @next/playwright@<next version>
```

With Cache Components, the helper also works against `next dev` with no extra setup. Use dev to inspect a route and a production build to prove its prefetch behavior.

### 1.3 Test rules

Start each test from a full page load of the source page. Visited routes stay mounted in React `<Activity>`, so a route you reached earlier can hide a regression. Scroll the link into view, then click it inside `instant()`. Pass Playwright's `baseURL` when the callback loads a page, so the helper sets up the pause before `page.goto()`.

Assert after `waitForURL`. Scope locators to visible content, use roles, and assert the destination's content, not only that a skeleton appeared. A test that starts showing a skeleton means a navigation became blocking. Fix the app, and do not relax the test.

This sketch locks the invoices list. The title and the table skeleton must be visible inside the lock, and the rows arrive after it releases:

```ts
// apps/dashboard/e2e/instant.spec.ts (pattern; not in the repo)
import { expect, test } from "@playwright/test"
import { instant } from "@next/playwright"

test.skip(process.env.EXPOSE_TESTING_API !== "1", "needs the flagged build")

test("the invoices list is instant on a client navigation", async ({
  page,
}) => {
  await signIn(page, "member") // the helper from e2e/smoke.spec.ts
  await page.goto("/") // full load of the source page
  await instant(page, async () => {
    await page.getByRole("link", { name: "Invoices" }).first().click()
    await page.waitForURL((url) => url.pathname === "/invoices")
    await expect(page.getByRole("heading", { name: "Invoices" })).toBeVisible()
    await expect(page.getByRole("cell", { name: "INV-1001" })).toHaveCount(0)
  })
  await expect(page.getByRole("cell", { name: "INV-1001" })).toBeVisible()
})
```

Add a canary: a test where a locked document load shows the shell but not the content. If the canary passes without the flag, the lock is not working.

### 1.4 Gate runbook

The instant spec needs a production build with the flag. `next start` must get the flag too, because it reads `next.config.ts` again. Without it the server ignores the lock and the canary fails.

1. Stop anything that holds port 3000. The Playwright config reuses an existing server outside CI, and an unflagged server would make the run meaningless.
2. Run the spec with the flag. Playwright builds and starts the app with its mock API, and the flag passes through the environment:

   ```bash
   EXPOSE_TESTING_API=1 pnpm --filter dashboard exec playwright test e2e/instant.spec.ts --workers=1
   ```

   In PowerShell, set `$env:EXPOSE_TESTING_API="1"` first.

3. Use one worker. The lock is per browser context.
4. Rebuild without the flag afterwards, so `apps/dashboard/.next` does not keep the testing API.

Do not build with `turbo` for this run. `EXPOSE_TESTING_API` is in `globalPassThroughEnv`, so Turborepo does not include it in the cache key. A flagged build can reuse a cached unflagged one, and the reverse. Call `next build` through `pnpm --filter dashboard exec`, or pass `--force`. If you want turbo to cache the two builds apart, move the variable to the `build` task's `env` list.

Never set `EXPOSE_TESTING_API` on a deploy or in a CI build that you ship. The flag puts the testing API in the production bundle.

### 1.5 Rules

Add tuning only when data asks for it: a failing instant test or a measured cost.

- Start with the default localized link. It is enough when the destination shell is useful, such as a static header and a fallback.
- Do not eagerly prefetch listings that read `searchParams`. Each prefetch is an uncacheable runtime render.
- Reach for `navigation()` or `"use cache: remote"` only after a failing instant test or a measured server cost shows the need.
- Before and after a prefetch change, count the prefetch requests at idle, after scrolling, and after hovering.

### 1.6 CI decision

CI runs `pnpm check` and `pnpm build`, then an end-to-end job for each of `dashboard` and `web` with `pnpm --filter <app> test:e2e`. The dashboard job runs against a mock API, so the ordinary smoke tests need no backend. The instant spec skips itself without the flag, so the plain `test:e2e` run never executes it.

If you move the instant spec into CI, give it its own job and its own flagged build. Keep that build out of any deployable artifact, and build the Docker image from a clean, unflagged `next build`.

<a name="2-large-file--media-uploads-presigned-url-architecture"></a>

## 2. Large file and media uploads

### 2.1 Constraints

Server Actions limit the request body to 1 MB by default. You can raise the limit with `experimental.serverActions.bodySizeLimit`. The dashboard does not set it. Streaming files of 10 MB or more through a Node.js or serverless instance uses memory, blocks the event loop, and ends in timeouts. When invoice attachments exceed the limit or cost too much to proxy, upload them directly to object storage.

### 2.2 The presigned direct upload pattern

The dashboard has no upload feature. The names below are placeholders for one.

| Step    | Call                                           | What happens                                                                                                                                                    |
| ------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request | Client Component to `createUploadTicketAction` | The action calls `requirePermission("invoices:write")` and checks access to the invoice. It validates the file type and size with Zod.                          |
| Sign    | Action to object storage                       | The action asks storage for a presigned `PUT` URL with a short lifetime. It returns `{ uploadUrl, objectKey }` with a server-assigned key bound to that upload. |
| Upload  | Client Component to object storage             | The browser sends the file with `fetch` and `PUT`. The file never passes through Next.js.                                                                       |
| Confirm | Client Component to `confirmUploadAction`      | The action authorizes again. It verifies the object's key, ownership, size, and type, links it to the invoice, and refreshes the data.                          |

The ticket action is an ordinary Server Action, so it follows the [action rules](data-fetching.md#81-server-actions):

```ts
// features/invoices/actions.ts (pattern; not in the repo)
"use server"

const UploadRequestSchema = z.object({
  invoiceId: z.string(),
  contentType: z.enum(["application/pdf", "image/png"]),
  size: z
    .number()
    .int()
    .positive()
    .max(25 * 1024 * 1024),
})

export async function createUploadTicketAction(input: unknown) {
  const session = await requirePermission("invoices:write")
  const parsed = UploadRequestSchema.safeParse(input)
  if (!parsed.success) return { ok: false as const, error: "invalid" }
  // signUpload is a placeholder for your storage client. The key is chosen here, never by the browser.
  const objectKey = `invoices/${parsed.data.invoiceId}/${crypto.randomUUID()}`
  const uploadUrl = await signUpload(objectKey, parsed.data, { expiresIn: 300 })
  return { ok: true as const, uploadUrl, objectKey }
}
```

Two repo details apply to this pattern:

- The content security policy in `apps/dashboard/lib/csp.ts` sets `connect-src 'self'`. Add the storage origin to that directive, or the browser blocks the `PUT`.
- The storage bucket needs a CORS rule that allows `PUT` from the dashboard origin.

Never trust the key that the browser sends back at the confirm step. Check that it matches a key the server issued for this user and invoice.

<a name="3-real-time-streaming--live-data-sse--channels"></a>

## 3. Real-time streaming and live data

<a name="31-server-sent-events-sse-route-handler"></a>

### 3.1 Server-Sent Events Route Handler

For an optional invoice status feed, open the stream from an authenticated `/api` Route Handler. Check `invoices:read` and return failures as JSON before you open the stream. Set `Content-Type: text/event-stream` and prevent caching. Clean up the stream, subscriptions, and timers when the client disconnects.

This handler calls `connection()` from `next/server`, not `io()`. In Server Components and queries, prefer `io()`, because it allows prefetching and works inside cache scopes. An event stream is one of the rare cases that needs `connection()`. It waits for a real request and blocks prefetching. A `<Link>` hover or a prefetch must never open a persistent stream and leak a server connection.

```ts
// apps/dashboard/app/api/invoices/events/route.ts (pattern; not in the repo)
import type { NextRequest } from "next/server"
import { connection } from "next/server"

import { requireApiPermission } from "@/lib/dal"

export async function GET(request: NextRequest) {
  // Wait for a real request and block prefetches.
  await connection()

  const auth = await requireApiPermission("invoices:read")
  if (auth instanceof Response) return auth

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      // subscribeToInvoiceChanges is a placeholder for your event source.
      const unsubscribe = subscribeToInvoiceChanges((event) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
      })
      request.signal.addEventListener("abort", () => {
        unsubscribe()
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  })
}
```

`requireApiPermission` answers a missing session with JSON `401` and a denied permission with JSON `403`, as [Route Handlers](data-fetching.md#74-route-handlers) describes. Do not send an event that contains data the caller may not read. Filter each event by the same permission rule.

### 3.2 Revalidating Server Components from real-time events

When an authorized event says invoice data changed, do not mirror the data in React state. Call `router.refresh()` from a small Client Component:

1. `router.refresh()` re-runs the route's Server Components.
2. React reconciles the result in place. Form inputs, focus, and scroll position stay.
3. Coalesce bursts of events so a busy stream does not refresh on every message.

```tsx
// features/invoices/components/invoice-live.tsx (pattern; not in the repo)
"use client"

import { useEffect } from "react"

import { useRouter } from "@/i18n/navigation"

export function InvoiceLive() {
  const router = useRouter()
  useEffect(() => {
    const source = new EventSource("/api/invoices/events")
    let timer: ReturnType<typeof setTimeout> | undefined
    source.onmessage = () => {
      clearTimeout(timer)
      timer = setTimeout(() => router.refresh(), 500)
    }
    return () => {
      clearTimeout(timer)
      source.close()
    }
  }, [router])
  return null
}
```

If the read uses a server cache, invalidate the affected entry where the write or the event is processed. A router refresh alone does not expire a server cache. `getInvoices` is fresh per request, so it needs no invalidation. The CSP `connect-src 'self'` already allows an `EventSource` to the same origin.

<a name="4-observability-background-tasks--error-telemetry"></a>

## 4. Observability, background tasks, and error telemetry

<a name="41-non-blocking-work-with-after"></a>

### 4.1 Nonblocking work with `after()`

`after()` from `next/server` schedules work that runs after the response finishes. Use it for audit logs, analytics, and notification dispatch that must not delay the user. Complete the invoice mutation before you return success. The callback is not a durable queue. If a follow-up must survive a process exit, record or enqueue it as part of the write.

```ts
// features/invoices/actions.ts (pattern; not in the repo)
import { after } from "next/server"

export async function markPaidAction(invoiceId: string) {
  const session = await requirePermission("invoices:write")

  // Critical path: the write.
  await patchInvoice(session.accessToken, invoiceId, { status: "paid" })
  refresh()

  // Nonblocking: audit trail after the response.
  after(async () => {
    await recordAudit({
      userId: session.userId,
      action: "invoice.paid",
      invoiceId,
    })
  })
}
```

`patchInvoice` and `recordAudit` are placeholders. The repo has no invoice update. `after()` also works in Server Components, Route Handlers, and the proxy. It does not make a route dynamic.

### 4.2 Centralized server error tracking with `instrumentation.ts`

`onRequestError` in `instrumentation.ts` captures unexpected errors from Server Components, Route Handlers, Server Actions, and the proxy. The dashboard ships it. It ignores Next.js control flow and prerender bail-outs, which are not failures, and logs one line for everything else:

```ts
// apps/dashboard/instrumentation.ts
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  const message = err instanceof Error ? err.message : String(err)
  const digest =
    typeof err === "object" && err !== null && "digest" in err
      ? String(err.digest)
      : undefined

  // Next.js control flow and prerender bail-outs are not failures.
  if (
    message.includes("NEXT_REDIRECT") ||
    message.includes("NEXT_NOT_FOUND") ||
    digest === "DYNAMIC_SERVER_USAGE" ||
    digest === "HANGING_PROMISE_REJECTION"
  )
    return

  // Route, method and digest only: no credentials, no business data.
  console.error(
    "[SERVER_ERROR]",
    JSON.stringify({
      message,
      digest,
      path: request.path,
      method: request.method,
      routeType: context.routeType,
    })
  )
}
```

Keep the payload to the route, the method, the digest, and the route type. Keep credentials and invoice data out of telemetry. Log internal backend addresses only on the server and show generic errors in the browser, as `apiResponse` does. To send errors to an APM or OpenTelemetry service, replace the `console.error` call. Await any async work in `onRequestError`, because Next.js triggers it when the server captures the error.

The browser has a separate file, `instrumentation-client.ts`. It runs before hydration and today only imports `lib/zod-config`, which turns off the Zod JIT so the content security policy needs no `unsafe-eval`.

## 5. Production architecture checklist

- [ ] The navigation test verifies what appears before and after dynamic data arrives, and a canary proves the lock works.
- [ ] No deploy or shipped CI build sets `EXPOSE_TESTING_API`.
- [ ] Large uploads check ownership and validate objects before saving references. The CSP allows only the storage origin that the app uses.
- [ ] A stream checks permissions before it sends events and closes when the client disconnects.
- [ ] Required follow-up work is durable. Diagnostics stay on the server.
