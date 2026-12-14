---
title: Advanced patterns
description: Large uploads, streaming, telemetry and instant-navigation tests.
---

# Advanced data fetching and production patterns

The dashboard already logs server errors in `apps/dashboard/instrumentation.ts`. See [server error tracking](#42-centralized-server-error-tracking-with-instrumentationts) for the fields it records.

The navigation test, attachment upload, event stream, and invoice update below are proposals. The dashboard has an invoice application programming interface (API) but no invoice page. See [data fetching](05-data-fetching.md) for the existing handlers and [authentication](07-authentication.md) for permissions.

<a name="1-instant-navigation--regression-testing-nextplaywright"></a>

## 1. Instant navigation and regression testing

### 1.1 Mental model

The dashboard enables Cache Components and Partial Prefetching. A default link prefetches the destination shell. Content that needs URL parameters can stream after the click. Use `prefetch={true}` to request that content earlier for a specific link.

The `instant()` helper pauses navigation so a test can inspect the shell. Keep the destination heading visible while data loads. Read runtime parameters, cookies, and uncached data inside a nearby `<Suspense>` boundary.

### 1.2 Setup

Check these prerequisites before adding a navigation test.

| Piece                                                                               | State                                                    |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `experimental.exposeTestingApiInProductionBuild` in `apps/dashboard/next.config.ts` | Present. It follows `EXPOSE_TESTING_API === "1"`.        |
| `EXPOSE_TESTING_API` in `turbo.json` `globalPassThroughEnv`                         | Present. Turborepo passes it through without hashing it. |
| Playwright config, mock API, and `e2e/smoke.spec.ts`                                | Present. See `apps/dashboard/playwright.config.ts`.      |
| `@next/playwright` dependency and an instant spec                                   | Not installed. Add them with the first instant test.     |

Install the helper in the dashboard when you add the first test. Match its version to `next` in `apps/dashboard/package.json`. For Next.js 16.5.1, run this command at the repository root.

```sh
pnpm --filter dashboard add -D -E @next/playwright@16.5.1
```

Use `next dev` to inspect a route. For a production build, enable the testing API as described in section 1.4.

### 1.3 Test rules

Start with a full load of the source page. A previously visited destination can retain its content under React Activity. Click the link inside `instant()`. Wait for the destination URL and check visible content while the navigation pauses.

This example requires an authenticated test fixture, a link to the proposed invoice page, and an uncached row named `INV-1001`. The current smoke tests cover signed-out visits and provide no sign-in helper.

```ts
// apps/dashboard/e2e/instant.spec.ts (proposal)
import { expect, test } from "@playwright/test"
import { instant } from "@next/playwright"

test.skip(process.env.EXPOSE_TESTING_API !== "1", "needs the flagged build")

test("the invoices list is instant on a client navigation", async ({
  page,
}) => {
  // Provide an authenticated page through a Playwright fixture.
  await page.goto("/") // full load of the source page
  await instant(page, async () => {
    await page.getByRole("link", { name: "Invoices" }).click()
    await page.waitForURL((url) => url.pathname === "/invoices")
    await expect(page.getByRole("heading", { name: "Invoices" })).toBeVisible()
    await expect(page.getByRole("cell", { name: "INV-1001" })).not.toBeVisible()
  })
  await expect(page.getByRole("cell", { name: "INV-1001" })).toBeVisible()
})
```

Check that the row appears after the pause ends. Also test a document load inside `instant()` with Playwright's `baseURL`. Confirm that the dynamic row stays hidden until the callback returns.

### 1.4 Gate runbook

> Never enable `EXPOSE_TESTING_API` in a build that you deploy. Turborepo passes this variable through without including it in the cache key.

After adding the spec, run a dedicated test build. Check that ports 3001 and 4010 are free. Playwright can reuse existing servers locally. The dashboard configuration builds and starts Next.js and starts the mock API.

In PowerShell, set the flag for the test process and remove it before rebuilding.

```powershell
try {
    $env:EXPOSE_TESTING_API = "1"
    pnpm --filter dashboard exec playwright test e2e/instant.spec.ts --workers=1
} finally {
    Remove-Item Env:EXPOSE_TESTING_API
}
pnpm turbo run build --filter=dashboard --force
```

In a POSIX shell, scope the flag to the command.

```sh
EXPOSE_TESTING_API=1 pnpm --filter dashboard exec playwright test e2e/instant.spec.ts --workers=1
pnpm turbo run build --filter=dashboard --force
```

### 1.5 Rules

Measure prefetch requests at idle, after scrolling, and after hovering. Start with a localized link. Avoid eager prefetching for every filter because each URL may require another server render.

### 1.6 CI decision

The continuous integration workflow in `.github/workflows/ci.yml` runs ordinary end-to-end tests for both apps. The proposed spec skips those runs unless the flag is set. Give the flagged build a separate job and exclude its output from deployments.

<a name="2-large-file--media-uploads-presigned-url-architecture"></a>

## 2. Large file and media uploads

### 2.1 Constraints

Server Actions limit the request body to 1 MB by default. You can raise the limit with `experimental.serverActions.bodySizeLimit`. The dashboard does not set it. For larger attachments, send the file directly to object storage. The dashboard only needs to authorize the upload and verify the stored file.

### 2.2 The presigned direct upload pattern

Use a short-lived signed URL for one upload. The proposed flow has four steps.

| Step    | Call                                           | What happens                                                                                                                                                    |
| ------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request | Client Component to `createUploadTicketAction` | The action calls `requirePermission("invoices:write")` and checks access to the invoice. It validates the file type and size with Zod.                          |
| Sign    | Action to object storage                       | The action asks storage for a presigned `PUT` URL with a short lifetime. It returns `{ uploadUrl, objectKey }` with a server-assigned key bound to that upload. |
| Upload  | Client Component to object storage             | The browser sends the file with `fetch` and `PUT`. The file never passes through Next.js.                                                                       |
| Confirm | Client Component to `confirmUploadAction`      | The action authorizes again. It verifies the object's key, ownership, size, and type, links it to the invoice, and refreshes the data.                          |

The ticket action is an ordinary Server Action, so it follows the [action rules](05-data-fetching.md#81-server-actions).

```ts
// features/invoices/actions.ts (proposal)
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
  const invoice = await requireInvoiceAccess(session, parsed.data.invoiceId)
  const objectKey = `invoices/${invoice.id}/${crypto.randomUUID()}`
  await recordUploadTicket(session.userId, invoice.id, objectKey, parsed.data)
  const uploadUrl = await signUpload(objectKey, parsed.data, { expiresIn: 300 })
  return { ok: true as const, uploadUrl, objectKey }
}
```

Implement `requireInvoiceAccess`, `recordUploadTicket`, and `signUpload` against the chosen storage service and backend. Configure both ends of the browser request.

- The content security policy in `apps/dashboard/lib/csp.ts` sets `connect-src 'self'`. Add the storage origin to that directive, or the browser blocks the `PUT`.
- The storage bucket needs a cross-origin resource sharing rule that allows `PUT` from the dashboard origin.

Never trust the key that the browser sends back at the confirm step. Check that it matches a key the server issued for this user and invoice.

<a name="3-real-time-streaming--live-data-sse--channels"></a>

## 3. Real-time streaming and live data

<a name="31-server-sent-events-sse-route-handler"></a>

### 3.1 Server-Sent Events Route Handler

For an optional invoice status feed, open the stream from an authenticated `/api` Route Handler. Check `invoices:read` and return failures as JSON before you open the stream. Set `Content-Type: text/event-stream` and prevent caching. Clean up the stream, subscriptions, and timers when the client disconnects.

The example uses `connection()` to wait for a real request. Implement `subscribeToInvoiceChanges` to enforce access for each event and stop delivery when access expires. Send only a change notification.

```ts
// apps/dashboard/app/api/invoices/events/route.ts (proposal)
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
      const unsubscribe = subscribeToInvoiceChanges(auth, () => {
        controller.enqueue(encoder.encode("data: changed\n\n"))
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

`requireApiPermission` answers a missing session with JSON `401` and a denied permission with JSON `403`, as [Route Handlers](05-data-fetching.md#74-route-handlers) describes. Apply the same permissions to each event.

### 3.2 Revalidating Server Components from real-time events

When an authorized event says invoice data changed, do not mirror the data in React state. Call `router.refresh()` from a small Client Component.

1. `router.refresh()` re-runs the route's Server Components.
2. React reconciles the result in place. Form inputs, focus, and scroll position stay.
3. Coalesce bursts of events so a busy stream does not refresh on every message.

```tsx
// features/invoices/components/invoice-live.tsx (proposal)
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

If the read uses a server cache, invalidate the affected entry where the write or the event is processed. A router refresh alone does not expire a server cache. The proposed query reads fresh data per request. The dashboard's content security policy allows a same-origin `EventSource`.

<a name="4-observability-background-tasks--error-telemetry"></a>

## 4. Observability, background tasks, and error telemetry

<a name="41-non-blocking-work-with-after"></a>

### 4.1 Nonblocking work with `after()`

`after()` from `next/server` schedules work that runs after the response finishes. Use it for optional diagnostics. Record required audit events as part of the write. The callback can disappear if the process exits.

```ts
// features/invoices/actions.ts (proposal)
import { after } from "next/server"

export async function markPaidAction(invoiceId: string) {
  const session = await requirePermission("invoices:write")

  if (typeof invoiceId !== "string" || !invoiceId.trim())
    throw new Error("Invalid invoice")
  await requireInvoiceAccess(session, invoiceId)
  await patchInvoice(session.accessToken, invoiceId, { status: "paid" })
  refresh()

  after(async () => {
    await recordMetric({
      userId: session.userId,
      action: "invoice.paid",
      invoiceId,
    })
  })
}
```

The example assumes helpers for invoice access, updates, and metrics. Validate the invoice identifier before the update.

### 4.2 Centralized server error tracking with `instrumentation.ts`

The dashboard's `instrumentation.ts` filters messages containing `NEXT_REDIRECT` or `NEXT_NOT_FOUND`. It also skips the `DYNAMIC_SERVER_USAGE` and `HANGING_PROMISE_REJECTION` digests.

For other errors, `onRequestError` logs `[SERVER_ERROR]` with the message, digest, request path, method, and route type. The hook does not redact the message or path. Review both fields for credentials and business data before forwarding logs. Await any external reporting call.

In the browser, `instrumentation-client.ts` imports `lib/zod-config` before hydration. It disables Zod's just-in-time compilation so production validation can run without `unsafe-eval`.

## 5. Production architecture checklist

- [ ] The navigation test verifies what appears before and after dynamic data arrives, and a canary proves the lock works.
- [ ] No deploy or shipped CI build sets `EXPOSE_TESTING_API`.
- [ ] Large uploads check ownership and validate objects before saving references. The CSP allows only the storage origin that the app uses.
- [ ] A stream checks permissions before it sends events and closes when the client disconnects.
- [ ] Required follow-up work is durable. Diagnostics stay on the server.
