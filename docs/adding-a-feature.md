---
title: Add a feature
description: Add a dashboard feature end to end, in file order.
---

# Adding a feature

Add a dashboard feature in the order below. The examples use invoices, and every snippet is trimmed from a file in `apps/dashboard`. Read the [feature layout](project-structure.md#3-anatomy-of-a-feature-featuresname) and the [data fetching guide](data-fetching.md) before you start.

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

Create only the files your feature needs. The [feature README](../apps/dashboard/features/README.md) lists what each file owns. A feature with no writes has no `actions.ts`. A feature with no backend has no `server.ts`.

## 1–2. Schemas and the backend seam

Define the Zod schemas in `schemas.ts`. Both the server and the client can import them, so the file carries no `server-only` marker. The record has one schema, and the caller's input has another that holds only the fields the caller may set.

```ts
// features/invoices/schemas.ts
export const INVOICE_STATUSES = ["draft", "sent", "paid", "void"] as const

export const InvoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  customer: z.string(),
  amountCents: z.number().int(),
  currency: z.string(),
  status: z.enum(INVOICE_STATUSES),
  issuedAt: z.string(),
})

export type Invoice = z.infer<typeof InvoiceSchema>

/** What the caller may set. The backend assigns `id`, `status` and `issuedAt`. */
export const CreateInvoiceSchema = z.object({
  number: z.string().trim().min(1).max(40),
  customer: z.string().trim().min(1).max(120),
  amountCents: z.number().int().positive(),
  currency: z.enum(CURRENCIES),
})
```

Keep parsing helpers next to the schemas. `parseStatusFilter` turns an unknown `?status=` value into a status or `undefined`. `parseCreateForm` converts the decimal amount that the form posts into whole cents, so money is an integer everywhere else.

```ts
// features/invoices/schemas.ts
export function parseCreateForm(formData: FormData) {
  const amount = Number(formData.get("amount"))
  return CreateInvoiceSchema.safeParse({
    number: formData.get("number"),
    customer: formData.get("customer"),
    amountCents: Number.isFinite(amount)
      ? Math.round(amount * 100)
      : Number.NaN,
    currency: formData.get("currency"),
  })
}
```

`server.ts` is the only file that calls the backend. It starts with `import "server-only"`, calls `apiFetch` from `@/lib/http`, receives the access token as an argument, and parses every response with the schema. A failed request throws, so an outage cannot appear as an empty list.

```ts
// features/invoices/server.ts
import "server-only"

import { apiFetch } from "@/lib/http"

import { InvoicesSchema, type InvoiceStatus } from "./schemas"

/** `throw` for Route Handlers under `/api` (they answer in JSON); pages and actions redirect. */
type Options = { onUnauthorized?: "redirect" | "throw" }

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

Take endpoint paths and field constraints from the backend contract. Do not guess them. `postInvoice` in the same file sends the JSON body of a create request and parses the created invoice.

<a name="3-queries-authorize-and-dedupe"></a>

## 3. Queries authorize and deduplicate reads

Mark `queries.ts` server-only. Call `requirePermission` beside the read and hand the token to `server.ts`. Wrap the query in React's `cache` so that several Server Components in one render share a single call.

```ts
// features/invoices/queries.ts
import "server-only"

import { cache } from "react"

import { requirePermission } from "@/lib/dal"

import type { InvoiceStatus } from "./schemas"
import { fetchInvoices } from "./server"

/** Authorized read. Fresh on every request; `cache` only joins callers within one render. */
export const getInvoices = cache(async (status?: InvoiceStatus) => {
  const session = await requirePermission("invoices:read")
  return fetchInvoices(session.accessToken, { status })
})
```

`cache` lasts for one render. It does not keep invoices between requests, so a list is never stale for the next visitor. Authorization sits in the query because a layout cannot protect data: layouts do not rerender on every navigation, and an `await` there blocks streaming. Every route that reads invoices passes through the query. See [data fetching](data-fetching.md).

<a name="4-actions-authorize-validate-write-expire-redirect"></a>

## 4. Actions authorize, validate, and write

1. Add `"use server"` to `actions.ts`. A Server Action is a public endpoint, so the first statement authorizes.
2. Call `requirePermission("invoices:write")`, then validate the form with the Zod schema.
3. Write through `server.ts`. Return an expected refusal as a value and let any other failure throw.
4. Call `refresh()` so the next render reads fresh data. Redirect after the `try` block, because `redirect` works by throwing.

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

`ActionFailure` comes from `lib/action-result.ts`. Its `error` is a stable code, not a sentence, so the form can word it in either locale. `isExpectedDataError` is true for a backend `4xx`. A `5xx`, a network failure, and the signals that `redirect()` and `forbidden()` throw all pass through the `catch` unchanged. Import `redirect` from `@/i18n/navigation` so the redirect keeps the locale prefix. See [mutations](data-fetching.md#8-mutations) for tag invalidation and pending feedback.

A Route Handler under `app/api/` reuses the same schemas and `server.ts`. It calls `requireApiPermission`, which answers 401 or 403 as JSON instead of redirecting, and it passes `onUnauthorized: "throw"` to `server.ts`.

```ts
// app/api/invoices/route.ts
export async function POST(request: NextRequest) {
  const auth = await requireApiPermission("invoices:write")
  if (auth instanceof Response) return auth
  const input = CreateInvoiceSchema.safeParse(
    await request.json().catch(() => undefined)
  )
  if (!input.success) return jsonError(400, "invalid", "Invalid invoice")
  try {
    const invoice = await postInvoice(auth.accessToken, input.data, {
      onUnauthorized: "throw",
    })
    return Response.json(invoice, { status: 201 })
  } catch (error) {
    return respondError(error)
  }
}
```

## 5. Component placement

Put page-specific UI in the route's `_components/` folder, as `app/[locale]/(dashboard)/_components/dashboard-nav.tsx` does. Put invoice UI that several pages share in `features/invoices/components/`. Build with shadcn components from `@workspace/ui/components/*` and with Lucide icons.

Pass query results and Server Actions as props. The form is a Client Component that receives the action and renders its outcome with `useActionState`, so it holds no backend logic and a test can pass a fake action.

```tsx
// features/invoices/components/invoice-form.tsx
"use client"

type Props = {
  action: (
    previous: ActionFailure | undefined,
    formData: FormData
  ) => Promise<ActionFailure | undefined>
}

export function InvoiceForm({ action }: Props) {
  const t = useTranslations("invoices.form")
  const [state, formAction, pending] = useActionState(action, undefined)

  return (
    <form action={formAction} className="grid max-w-md gap-4">
      {/* ...inputs: number, customer, amount, currency... */}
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
}
```

Components that only render data, such as `invoice-table.tsx`, need no `"use client"`. Feature UI never imports `server.ts`, `queries.ts`, `lib/dal.ts`, or `lib/http.ts`. See [component placement](project-structure.md#31-component-scopes-and-placement).

<a name="6-routes-navigation-protection"></a>

## 6. Routes, navigation, and protection

1. Register the path in `config/routes.ts`. Add its prefix to `PROTECTED_PREFIXES` when it falls outside an existing one. `proxy.ts` uses that list for an optimistic redirect to sign-in, and the DAL is the real check.

   ```ts
   // config/routes.ts
   export const INVOICES_PATH = "/invoices"
   export const PROTECTED_PREFIXES = [INVOICES_PATH] as const
   ```

2. Add the permissions to the role matrix in `config/permissions.ts`.

   ```ts
   // config/permissions.ts
   export const { roles, permissionsOf, can } = definePermissions({
     admin: ["invoices:read", "invoices:write"],
     member: ["invoices:read", "invoices:write"],
     viewer: ["invoices:read"],
   })
   ```

3. Register the link in `config/navigation.ts` with the permission that shows it. A new `id` also needs a `nav.<id>` key in `messages/<locale>/layout.json`.

   ```ts
   // config/navigation.ts
   { id: "invoices", href: INVOICES_PATH, permission: "invoices:read" }
   ```

4. Check the permission again in the query and the action. A hidden link cannot protect a direct request.

For a page that only some roles may open, call `requirePermission` in a child under `<Suspense>`. A viewer who types `/invoices/new` then gets `forbidden.tsx` (403) and never sees a form the action would refuse.

```tsx
// app/[locale]/(dashboard)/invoices/new/page.tsx
async function WriteGate() {
  await requirePermission("invoices:write")
  return <InvoiceForm action={createInvoiceAction} />
}
```

Put the labels in the English and Vietnamese catalogs. Register a new catalog file in `i18n/namespaces.ts`. See [internationalization](internationalization.md).

<a name="7-the-page-compose-and-stream"></a>

## 7. The page composes and streams

The page renders its heading outside the runtime subtree, so the heading prerenders. Reads that depend on the request go in an async child under `<Suspense>`, with a fallback that has the size of the real table. The child awaits `searchParams`, because the page body would otherwise block the whole route. See [asynchronous route parameters](routing-and-layouts.md#52-asynchronous-params-and-searchparams).

```tsx
// app/[locale]/(dashboard)/invoices/page.tsx
export default async function InvoicesPage({
  searchParams,
}: PageProps<"/[locale]/invoices">) {
  const t = await getTranslations("invoices")
  return (
    <div className="grid gap-4">
      {/* ...title and the "new" link... */}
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

The filter is a row of links to `?status=`, so a reload or a shared link keeps it. See [client state](client-state.md) for why the URL owns it. Pages never import `server.ts`. They call the query.

## 8. Tests

Put Vitest files next to the code in `features/invoices/__tests__/`.

- `schemas.test.ts` covers the Zod schemas and `parseCreateForm`.
- `server.test.ts` mocks `@/lib/http` and checks the path, the token, and that a response that breaks the schema throws.
- `actions.test.ts` mocks `@/lib/dal`, `../server`, and `@/i18n/navigation`. It proves that the permission check runs before the form is read, that bad input never reaches the backend, and that a `4xx` becomes a code while a `5xx` rethrows.

```ts
// features/invoices/__tests__/actions.test.ts
it("checks invoices:write before it reads the form", async () => {
  requirePermission.mockRejectedValue(new Error("forbidden"))
  await expect(createInvoiceAction(undefined, form())).rejects.toThrow(
    "forbidden"
  )
  expect(requirePermission).toHaveBeenCalledWith("invoices:write")
  expect(postInvoice).not.toHaveBeenCalled()
})
```

Add a case to `config/__tests__/navigation.test.ts` for a new permission or protected path. Add a Playwright test to `e2e/smoke.spec.ts` for a new route. The existing tests sign in as `member` and `viewer` against the mock API (`scripts/mock-api.mjs`), and one asserts the 403 page for a viewer.

## Before you finish

- [ ] The page composes the feature and the feature imports its own files directly.
- [ ] Every uncached read has a sized fallback.
- [ ] Mutations check access, validate input, write, and refresh the affected data.
- [ ] Both locale catalogs contain the new text.
- [ ] Run `pnpm check` from the workspace root, and `pnpm build` when the change touches routing or caching.
- [ ] Open the page in the running dashboard at `http://localhost:3000` with a role that can read and a role that cannot.
