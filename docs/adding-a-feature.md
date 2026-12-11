---
title: Add a feature
description: Add a dashboard feature end to end, in file order.
group: guides
---

# Adding a feature

Add a dashboard feature in the order below. The examples use invoices. Read the [feature layout](project-structure.md#3-anatomy-of-a-feature-featuresname) and [data fetching guide](data-fetching.md) before you start.

## Order of work

| Step | File                                                                | Result                                                 |
| ---- | ------------------------------------------------------------------- | ------------------------------------------------------ |
| 1    | `features/invoices/schemas.ts`                                      | Define validated invoice data and action input.        |
| 2    | `features/invoices/server.ts`                                       | Isolate backend calls and parse responses.             |
| 3    | `features/invoices/queries.ts`                                      | Authorize and read invoices.                           |
| 4    | `features/invoices/actions.ts`                                      | Authorize and apply changes.                           |
| 5    | `features/invoices/components/`                                     | Render invoice data and handle interaction.            |
| 6    | `config/routes.ts`, `config/navigation.ts`, `config/permissions.ts` | Register the path, filter the link, and define access. |
| 7    | `app/[locale]/`                                                     | Compose the route and stream request-time content.     |
| 8    | `features/invoices/__tests__/` and `e2e/`                           | Cover the feature and its route.                       |

Create the files your feature needs. See the [feature README](../apps/dashboard/features/README.md).

## 1–2. Schemas and the backend seam

Define Zod schemas in `schemas.ts`. Share them across the server and client where both need validation. The invoice record has this shape.

```ts
import { z } from "zod"

export const InvoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  customer: z.string(),
  amountCents: z.number().int(),
  currency: z.string(),
  status: z.enum(["draft", "sent", "paid", "void"]),
  issuedAt: z.string(),
})

export type Invoice = z.infer<typeof InvoiceSchema>
```

The snippet illustrates the record fields. Match field constraints and endpoint paths to the backend contract. Define a separate input schema for the fields the caller can change.

Mark `server.ts` with `import "server-only"`. Call `apiFetch` there, pass the authorized session's access token as needed, and parse the response with the invoice schema. Let failed requests throw so an outage cannot appear as an empty list.

<a name="3-queries-authorize-and-dedupe"></a>

## 3. Queries authorize and deduplicate reads

Mark `queries.ts` as server-only. Call `requirePermission("invoices:read")` beside the read and pass the token to `server.ts`. Wrap the query in React's `cache` when several Server Components call it with the same arguments. Keep invoice reads fresh across requests.

<a name="4-actions-authorize-validate-write-expire-redirect"></a>

## 4. Actions authorize, validate, and write

1. Add `"use server"` to `actions.ts`.
2. Call `requirePermission("invoices:write")` and validate the fields and invoice ID with Zod. Check authorization for the particular record wherever the backend contract requires it.
3. Write through `server.ts`. Return expected errors as values through `lib/action-result.ts` and let unexpected failures throw.
4. Call `refresh()` for fresh reads or invalidate the affected tags for cached reads. If the flow redirects, call the localized redirect after the `try` block.

See [server mutations](data-fetching.md#8-mutations) for invalidation and pending feedback.

## 5. Component placement

Put page-specific UI in the route's `_components/` folder. Put invoice UI shared within the feature in `features/invoices/components/`. Use shadcn components from `@workspace/ui/components/*` and Lucide icons.

Pass query results and Server Actions as props. A form can use `useActionState` to render validation and pending state. Feature UI stays independent of `server.ts`, `queries.ts`, `lib/dal.ts`, and `lib/http.ts`. See [component placement](project-structure.md#31-component-scopes-and-placement).

<a name="6-routes-navigation-protection"></a>

## 6. Routes, navigation, and protection

1. Register the path in `config/routes.ts`. Update the protected prefixes if the path falls outside an existing one.
2. Register the link in `config/navigation.ts` with `invoices:read`.
3. Check the permission in the query and the action. A hidden link cannot protect a direct request.
4. Put labels in the English and Vietnamese catalogs. See [internationalization](internationalization.md).

<a name="7-the-page-compose-and-stream"></a>

## 7. The page composes and streams

Keep the title outside the runtime subtree. Call the invoice query from an async Server Component under `<Suspense>`. Give the fallback the size of the real table. Read `params` or `searchParams` inside the child when the child needs them. See [asynchronous route parameters](routing-and-layouts.md#52-asynchronous-params-and-searchparams).

## 8. Tests

- Test schemas, response parsing, and expected action failures in `features/invoices/__tests__/`.
- Test the read and write permissions. Exercise a forbidden request and an unauthenticated API request that returns JSON.
- Add a Playwright smoke test for a new route. Open the page in the running dashboard at `http://localhost:3000`.

<a name="checklist-before-you-say-done"></a>

## Before you finish

- [ ] The page composes the feature and the feature imports its own files directly.
- [ ] Every uncached read has a sized fallback.
- [ ] Mutations check access, validate input, write, and refresh the affected data.
- [ ] Both locale catalogs contain the new text.
- [ ] Run `pnpm lint`, `pnpm typecheck`, and `pnpm build` from the workspace root.
