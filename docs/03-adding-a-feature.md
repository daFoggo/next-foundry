---
title: Add a dashboard feature
description: Plan related changes, follow the invoice API and choose the checks that protect a new feature.
---

# Add a dashboard feature

Use this guide when a change spans routes, data access or user interaction. Read [project structure](01-project-structure.md) and [testing strategy](02-testing-strategy.md) first. Paths below start at `apps/dashboard/` unless stated otherwise.

The repository has a working [invoice API](../apps/dashboard/app/api/invoices/route.ts). It has no invoice pages, navigation menu or interactive sign-in form. The page and action examples below describe an extension.

## 1. Define the outcome

Write one example for each operation. Include the actor, input, expected result and forbidden effects. Group operations around shared data and rules. Start with one path that a caller can exercise.

For example, a team adding invoice screens could plan the following work.

| Operation         | Existing contract                                                                              | What the screen would add                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| List invoices     | A reader can request invoices and optionally filter by status.                                 | Show rows, empty results and a recoverable failure as distinct states.                       |
| Create an invoice | A writer can submit a valid record. The backend assigns its identifier, status and issue date. | Show a form and return the user to the updated list after success.                           |
| Refuse a write    | A viewer can read invoices but cannot create one.                                              | Keep the write unavailable. Reject a direct request even if the user bypasses the interface. |

Inspect the [role matrix](../apps/dashboard/config/permissions.ts), [schemas](../apps/dashboard/features/invoices/schemas.ts) and existing tests before adding files. A read-only feature can skip the mutation steps. An API-only feature can stop at the handler and its checks.

## 2. Define inputs and outputs

Put shared Zod schemas in `features/<name>/schemas.ts`. Keep this module safe to import from either side of the server boundary.

- Separate caller input from backend records. Forward only validated fields.
- Derive TypeScript types from schemas. Use the backend contract for limits, currencies and status values.
- Define what missing, empty and unknown values mean. The invoice API treats an unknown status as an omitted filter. Invalid create input yields HTTP 400.
- Store the amount in the unit required by the API. `CreateInvoiceSchema` accepts positive integer `amountCents`. A decimal form needs a separate conversion rule and boundary tests.

## 3. Connect to the backend

Put backend calls in `features/<name>/server.ts`. Start the module with `import "server-only"`. Pass the caller's token into the function. Use `apiFetch` from `@/lib/http` and validate the response before returning it.

The [invoice server module](../apps/dashboard/features/invoices/server.ts) uses `URLSearchParams` for the filter. It parses the list with `InvoicesSchema` and a created record with `InvoiceSchema`. A failed request throws. An empty list means the backend returned no records.

Choose the entry point that matches the caller.

| Caller           | Access check                                                | Response                                                                 |
| ---------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| Server Component | Call `requirePermission` in a server-only query.            | Return data or let the framework handle redirects and access failures.   |
| Form             | Call `requirePermission` at the start of the Server Action. | Return a stable code for expected refusals. Rethrow unexpected failures. |
| HTTP client      | Call `requireApiPermission` in the Route Handler.           | Return its denial response directly. Keep failures in JSON.              |

Keep authorization beside each protected operation. A shared layout can remain mounted while the user changes pages. See [authentication](07-authentication.md).

## 4. Add the entry point

### HTTP handler

Follow [GET and POST for invoices](../apps/dashboard/app/api/invoices/route.ts). Both handlers check permission first. POST validates the body before writing and returns HTTP 201 on success.

Pass `onUnauthorized: "throw"` to the server function. Use `respondError` to convert backend failures to safe JSON. A client calling an API must not receive an HTML sign-in page.

### Page query

For a future list page, add `features/invoices/queries.ts`. The following example joins identical reads during one render.

```ts
import "server-only"

import { cache } from "react"

import { requirePermission } from "@/lib/dal"

import type { InvoiceStatus } from "./schemas"
import { fetchInvoices } from "./server"

export const getInvoices = cache(async (status?: InvoiceStatus) => {
  const session = await requirePermission("invoices:read")
  return fetchInvoices(session.accessToken, { status })
})
```

The page imports the query. It never imports `server.ts` directly. Check [data fetching](05-data-fetching.md) before sharing results across requests.

### Form action

A future create form would post to `features/invoices/actions.ts`. Start the module with `"use server"`.

1. Authorize with `requirePermission("invoices:write")` before reading the form.
2. Parse only the fields the caller can set. Reject invalid input before contacting the backend.
3. Call `postInvoice` with the session token and parsed data.
4. Return an `ActionFailure` code for expected refusals. Map known codes to translated messages. Rethrow unexpected failures and framework control signals.
5. Refresh the affected view. Invalidate shared cached data when the write changes it. Keep the localized redirect outside the catch block.

Use the [action result type](../apps/dashboard/lib/action-result.ts) and [error helpers](../apps/dashboard/lib/errors.ts). A form can use `useActionState` for pending and rejected submissions. Prevent duplicate submissions while a write is pending.

## 5. Compose the interface

Keep feature components in `features/<name>/components/`. Pass data and actions as props. Keep route-specific composition in `app/[locale]/`. Import shared primitives through `@workspace/ui/components/*`.

Use Server Components for static content. Add a client boundary only around the interaction that needs it. Put a shareable filter in the URL. Consult [client state](10-client-state.md) before adding a store.

Add text to the English and Vietnamese catalogs. Register new namespaces in `i18n/namespaces.ts` and `i18n/global.d.ts`. Follow [internationalization](06-internationalization.md) for links, amounts and dates.

## 6. Register and protect routes

Define new paths in `config/routes.ts`. For a protected page, extend `isProtectedPath` and check the path with and without a locale prefix through the proxy. The current implementation protects the dashboard home page.

Add any new permission to `config/permissions.ts`. If you add navigation, show links only to the intended audience. Keep access checks in the operation even when the link is hidden.

## 7. Stream only delayed content

Keep the heading visible during navigation. A list page can pass `searchParams` to a child that awaits it and calls the authorized query. Wrap that child in `Suspense` with a fallback sized for the list. Avoid a page-wide fallback.

For example, this excerpt assumes the feature supplies `InvoiceList` and `ListPlaceholder`. It leaves the heading outside the boundary.

```tsx
<main>
  <h1>{t("title")}</h1>
  <Suspense fallback={<ListPlaceholder />}>
    <InvoiceList searchParams={searchParams} />
  </Suspense>
</main>
```

Keep private data out of the static heading. See [routing and layouts](04-routing-and-layouts.md) for status codes and error boundaries.

## 8. Verify the risks

Choose tests before implementing a new rule. Reuse the nearest check that can fail for the right reason. The existing [invoice tests](../apps/dashboard/features/invoices/__tests__) cover schemas and backend calls.

| If this changes    | Evidence to look for                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Accepted amounts   | Check the valid boundary and invalid classes directly against the schema.                                                                  |
| Access to writes   | Verify denial before any backend write. Check allowed and denied roles at the permission boundary.                                         |
| API error behavior | Send a request and check status and JSON. The [dashboard smoke suite](../apps/dashboard/e2e/smoke.spec.ts) already checks anonymous reads. |
| User navigation    | Exercise one representative browser journey when routing, locale or interaction introduces a new risk.                                     |

A new file or route alone does not justify another suite. Extend an existing journey if it exposes the new failure. Follow [Contributing](../CONTRIBUTING.md#run-the-checks) for the final commands. Report any signed-in path you could not exercise.
