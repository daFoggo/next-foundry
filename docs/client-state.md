---
title: Client state
description: Where a value lives and when to use Zustand.
group: architecture
---

# Client state

## 1. Mental model

Choose where a value lives by who owns it and when it should reset.

| State                                    | Owner                                                             |
| ---------------------------------------- | ----------------------------------------------------------------- |
| Invoice records                          | The server query.                                                 |
| Filters, search, and pagination          | URL search parameters.                                            |
| Selected invoice rows and open menus     | The closest Client Component that owns the interaction.           |
| Selection shared across distant controls | A feature-level provider, when passing props becomes impractical. |

See [interactive lists](data-fetching.md#72-interactive-lists-and-forms-without-a-client-data-library) for URL state.

## 2. Where code lives

Keep invoice selection in `features/invoices/components/`. Mount a provider near the table and bulk-action toolbar if they need shared state. Compose separate features in `app/` through props and callbacks.

## 3. Creating a store

Start with `useState` in the table and toolbar's shared parent. Keep a set of invoice IDs so refreshed records can replace server props independently.

```tsx
"use client"

import { useState } from "react"

export function useInvoiceSelection() {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  )

  function toggle(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return { selectedIds, toggle, clear: () => setSelectedIds(new Set()) }
}
```

Call the hook once in the parent. Pass the state and callbacks to the table and toolbar. If you later introduce an external store, create one instance per mounted provider.

<a name="4-reading-state-selectors"></a>

## 4. Reading state

Read whether a row is selected with `selectedIds.has(invoice.id)`. Derive the count from the active selection. Keep invoice status in server data. When selection applies only to visible rows, clear it or intersect it with the new rows when the filter changes.

## 5. Next.js specifics

### 5.1 Never a module-level store

Keep mutable state per component or provider instance. A module-level store that changes during server rendering can share data between requests.

### 5.2 Server Components cannot use the hook

Server Components pass serializable initial props to the Client Component. If the initial props require a session or another runtime value, resolve them under `<Suspense>`.

### 5.3 State outlives navigation

With Cache Components, Next.js can keep routes mounted while hidden. Decide when selection should reset. Clear on a filter change or key the selection subtree by the value that defines its scope. Keep state scoped to the signed-in user and clear it at sign-out.

### 5.4 Hydration

Use the same initial selection during server rendering and hydration. Read browser storage after hydration if the feature uses it.

<a name="6-middleware"></a>

## 6. Optional persistence and tooling

Persist settings only when a user expects them to survive a reload. Validate stored values when you load them. Keep invoice selection transient and omit credentials from browser storage.

If a store grows, use the browser's React debugging tools to identify which state changes trigger renders. Prefer immutable updates so subscriptions can detect changes.

## 7. Testing

- Toggle one invoice and confirm the toolbar count matches.
- Refresh the rows and confirm that selection follows IDs.
- Change the filter and verify the intended reset behavior.
- Verify that a different signed-in user receives a fresh selection.

## 8. Anti-patterns

| Pattern                                 | Use instead                                                     |
| --------------------------------------- | --------------------------------------------------------------- |
| Copy server records into a store        | Keep records in query props and store selected IDs.             |
| Mirror a URL filter in client state     | Read the URL and pass the validated filter to the server query. |
| Share one mutable store across requests | Create state inside the component or provider.                  |
| Reuse selection across signed-in users  | Scope the subtree to the current user.                          |

## 9. Checklist

- [ ] The selection has a single owner and a defined reset point.
- [ ] Server records and filters retain their own sources.
- [ ] Initial state matches before and after hydration.
- [ ] Server Actions verify permissions and revalidate selected IDs before they write.

## 10. Sources and verification

Read `app/guides/preserving-ui-state.md` in the installed Next.js docs for the behavior of hidden routes. Use the test cases above to verify the feature's reset behavior.
