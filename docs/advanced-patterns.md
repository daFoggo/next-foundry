---
title: Advanced patterns
description: Large uploads, streaming, telemetry and instant-navigation tests.
group: architecture
---

# Advanced data fetching and production patterns

Apply these patterns when a feature needs them. The examples extend the invoice feature. See [data fetching](data-fetching.md) for ordinary reads and writes.

<a name="1-instant-navigation--regression-testing-nextplaywright"></a>

## 1. Instant navigation and regression testing

### 1.1 Mental model

With Cache Components and Partial Prefetching, a link can show the route shell before its uncached data arrives. Test which user-visible content appears during that interval. Keep the route's title and sized fallbacks available without the runtime read.

### 1.2 Setup

Match `@next/playwright` to the installed Next.js version when adding an instant-navigation test. The experimental `instant()` helper works in development with Cache Components. A production-like test build needs `experimental.exposeTestingApiInProductionBuild`.

### 1.3 Test rules

Load the source page, then start the navigation inside `instant()`. Wait for the destination URL and check visible content. Assert the intended shell or data inside the lock. Once it releases, verify that dynamic rows arrive. Use the real session and fixture the route needs.

### 1.4 Gate runbook

1. Run the development check against `http://localhost:3000`. Inspect the Navigation Inspector if a route blocks.
2. For production prefetch behavior, enable the testing API for an isolated dashboard build and test server. If a flag controls it through Turborepo, include the flag in the build cache inputs.
3. Start that build on the dashboard port. Run the relevant Playwright spec against it.
4. Run a control case where the lock shows the shell but hides a known dynamic region. Build deployable artifacts with the testing API disabled.

### 1.5 Rules

Start with the default localized link. Use a sized fallback for dynamic content. Try eager prefetch on an individual link only after measuring the current behavior. Count the requests from idle, scrolling, and hovering if you change a listing's prefetch policy.

### 1.6 CI decision

Run ordinary smoke tests in CI. If you add the instant test to CI, isolate its flagged build and keep the testing API out of deployable artifacts.

<a name="2-large-file--media-uploads-presigned-url-architecture"></a>

## 2. Large file and media uploads

### 2.1 Constraints

Server Actions have a request body limit. When invoice attachments exceed the configured limit or cost too much to proxy through the app, upload directly to object storage.

### 2.2 The presigned direct upload pattern

| Step    | Action                                                                                                                              |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Request | Check `invoices:write` and access to the invoice. Validate the file type and size.                                                  |
| Sign    | Return a short-lived upload URL and a server-assigned object key bound to that upload.                                              |
| Upload  | Send the file from the client to storage.                                                                                           |
| Confirm | Check access again. Verify the object's key, ownership, size, and type before linking it to the invoice. Refresh the affected data. |

<a name="3-real-time-streaming--live-data-sse--channels"></a>

## 3. Real-time streaming and live data

<a name="31-server-sent-events-sse-route-handler"></a>

### 3.1 Server-Sent Events Route Handler

For an optional invoice status feed, open the stream from an authenticated `/api` Route Handler on an actual request. Check `invoices:read` and return errors as JSON using `respondError` before opening the stream. Set `Content-Type: text/event-stream` and prevent caching. Clean up the stream, subscriptions, and timers on cancellation.

### 3.2 Revalidating Server Components from real-time events

When an authorized event says invoice data changed, call `router.refresh()` to re-render the route. Coalesce bursts of events. If the read uses a server cache, invalidate the affected entry where the write or event is processed. A router refresh alone does not expire a server cache.

<a name="4-observability-background-tasks--error-telemetry"></a>

## 4. Observability, background tasks, and error telemetry

<a name="41-non-blocking-work-with-after"></a>

### 4.1 Nonblocking work with `after()`

Use `after()` from `next/server` for noncritical telemetry after the response. Complete the invoice mutation before returning success. If a follow-up must survive a process exit, record or enqueue it durably as part of the write.

### 4.2 Centralized server error tracking with `instrumentation.ts`

Use `onRequestError` in `instrumentation.ts` to capture unexpected request failures. Include the route, method, and an error identifier. Keep credentials and invoice data out of telemetry. Log internal backend addresses only on the server and show generic browser errors.

## 5. Production architecture checklist

- [ ] The navigation test verifies what appears before and after dynamic data arrives.
- [ ] Large uploads check ownership and validate objects before saving references.
- [ ] A stream checks permissions before it sends events and closes when the client disconnects.
- [ ] Required follow-up work is durable. Diagnostics stay on the server.
