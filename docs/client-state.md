---
title: Client state
description: Where a value lives and when to use Zustand.
---

# Client state

This guide covers state that only the browser owns. Most values do not belong here. Check the table in section 1 first, and add a store only for the last row.

The dashboard has no Zustand dependency today. The invoice list needs none: its filter is in the URL and its form state comes from `useActionState`. Sections 3 to 6 show the shape to use when a feature needs shared client-only state. Add the dependency to the app that uses it with `pnpm --filter dashboard add zustand`.

## 1. Mental model

Choose where a value lives by who owns it and when it should reset.

| State                                    | Owner                                                             | Example in `apps/dashboard`                           |
| ---------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| Invoice records                          | The server query.                                                 | `getInvoices` in `features/invoices/queries.ts`.      |
| Filters, search, and pagination          | URL search parameters.                                            | `InvoiceFilter` links to `?status=paid`.              |
| Form result and pending flag             | `useActionState` in the form.                                     | `InvoiceForm`.                                        |
| Selected rows and open menus             | The closest Client Component that owns the interaction.           | None yet. Use `useState` in the table or its toolbar. |
| Selection shared across distant controls | A feature-level provider, when passing props becomes impractical. | None yet. Section 3 shows the store.                  |

A filter in the URL survives a reload and works in a shared link. `InvoiceFilter` renders plain links and holds no state:

```tsx
// features/invoices/components/invoice-filter.tsx
<Link
  key={status}
  href={{ pathname: INVOICES_PATH, query: { status } }}
  className={buttonVariants({
    variant: variant(active === status),
    size: "sm",
  })}
>
  {t(`status.${status}`)}
</Link>
```

See [interactive lists](data-fetching.md#72-interactive-lists-and-forms-without-a-client-data-library) for URL state. Never copy server records into a store. The query is the cache, and a copy goes stale after the next `refresh()`.

Use one store per feature. Features cannot import each other, so state that two features share belongs in `app/`, passed down as props and callbacks. Do not merge their stores.

## 2. Where code lives

The tree below is a plan for a selection feature. The dashboard does not contain these files yet.

```text
features/invoices/store.ts                           createSelectionStore(initState) factory and types
features/invoices/components/selection-provider.tsx  "use client": context, useState(() => create...), hook
features/invoices/components/invoice-table.tsx       reads with useSelectionStore(selector) once it needs selection
app/[locale]/(dashboard)/invoices/page.tsx           mounts the provider, passes initState
```

| Concern                               | Location                                          | Why                                                                                                                                  |
| ------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Store factory, state and action types | `features/<name>/store.ts`                        | Plain TypeScript with no `"use client"` and no server imports.                                                                       |
| Provider and context hook             | `features/<name>/components/`                     | A Client Component. The feature boundary already keeps `components/` away from `server.ts`.                                          |
| Where the provider mounts             | A page or route layout in `app/`                  | `app/` composes. Mount providers as deep as possible so they wrap less of the tree.                                                  |
| Values from the server or the request | Read in `queries.ts`, pass as an `initState` prop | The store never fetches.                                                                                                             |
| Writes to the backend                 | `actions.ts`, not store actions                   | Store actions change client state only.                                                                                              |
| A store in `packages/`                | Do not                                            | Extract only under the rules in [project structure](project-structure.md#6-monorepo-package-extraction-when-to-extract-to-packages). |

## 3. Creating a store

Start with `useState` in the common parent of the table and its toolbar. Keep a set of invoice IDs, not invoice objects, so refreshed server props replace the rows without touching the selection.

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

Call the hook once in the parent and pass the state down as props. When the table and the toolbar sit far apart, move to a store. Build it with `createStore` from `zustand/vanilla`, one instance per provider, shared through React context. A module-level `create()` store is wrong here, because the server would share it between requests (section 5.1).

```ts
// features/invoices/store.ts
import { createStore } from "zustand/vanilla"

export type SelectionState = { selectedIds: ReadonlySet<string> }
export type SelectionActions = {
  toggle: (id: string) => void
  clear: () => void
}
export type SelectionStore = SelectionState & SelectionActions

export const defaultInitState: SelectionState = { selectedIds: new Set() }

export const createSelectionStore = (
  initState: SelectionState = defaultInitState
) =>
  createStore<SelectionStore>()((set, _get, store) => ({
    ...initState,
    toggle: (id) =>
      set((state) => {
        const next = new Set(state.selectedIds)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return { selectedIds: next }
      }),
    clear: () => set(store.getInitialState()),
  }))

export type SelectionStoreApi = ReturnType<typeof createSelectionStore>
```

The provider creates the store once with `useState`. The hook throws outside the provider, so a missing provider fails at the first render instead of returning `undefined`.

```tsx
// features/invoices/components/selection-provider.tsx
"use client"

import { createContext, use, useState } from "react"
import { useStore } from "zustand"

import {
  createSelectionStore,
  type SelectionState,
  type SelectionStore,
  type SelectionStoreApi,
} from "../store"

const SelectionStoreContext = createContext<SelectionStoreApi | null>(null)

export function SelectionStoreProvider({
  children,
  initState,
}: {
  children: React.ReactNode
  initState?: SelectionState
}) {
  const [store] = useState(() => createSelectionStore(initState))
  return <SelectionStoreContext value={store}>{children}</SelectionStoreContext>
}

export function useSelectionStore<T>(
  selector: (state: SelectionStore) => T
): T {
  const store = use(SelectionStoreContext)
  if (!store)
    throw new Error(
      "useSelectionStore must be used within SelectionStoreProvider"
    )
  return useStore(store, selector)
}
```

React 19 renders the context as `<Context value={...}>` and reads it with `use`. Both forms replace `Context.Provider` and `useContext`. The page mounts the provider and passes the initial state:

```tsx
// in app/[locale]/(dashboard)/invoices/page.tsx: composition only
<SelectionStoreProvider>
  <InvoiceTable invoices={invoices} />
  <BulkActions />
</SelectionStoreProvider>
```

Initial state that comes from the request, such as a cookie, needs an async Server Component under `<Suspense>`. Resolve the value there and pass it down:

```tsx
async function Init() {
  const value = (await cookies()).get("density")?.value
  return (
    <DensityStoreProvider
      initState={{ density: value === "compact" ? "compact" : "comfortable" }}
    >
      <Density />
    </DensityStoreProvider>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-8 w-48" />}>
      <Init />
    </Suspense>
  )
}
```

Rules from the Zustand API:

- Write `createStore<T>()(...)`, with the extra call, so the state type is annotated and the rest is inferred.
- Call `set`, `get`, and `store` inside actions. Do not call them while the creator runs.
- `set` merges one level. Copy nested objects. `set(next, true)` replaces the whole state and drops the actions.
- Never mutate state. Recreate a `Set` or a `Map` before you change it, as `toggle` does.
- Keep actions inside the store. `clear` is `set(store.getInitialState())`.
- Keep derived values out of the store. Compute them in a selector.

<a name="4-reading-state-selectors"></a>

## 4. Reading state

A component that reads with a selector re-renders only when the selected value changes by `Object.is`.

```tsx
// in a row component under features/invoices/components/
const selected = useSelectionStore((s) => s.selectedIds.has(invoice.id))
const toggle = useSelectionStore((s) => s.toggle)
```

| Selector                                                         | Result                                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `(s) => s.selectedIds.has(id)`, one call per value               | Correct. The component re-renders only when that value changes.                |
| `useShallow((s) => ({ n: s.selectedIds.size, clear: s.clear }))` | Correct for an object or array result. Import it from `zustand/react/shallow`. |
| `(s) => s`                                                       | Works, and re-renders on every change.                                         |
| `(s) => ({ n: s.selectedIds.size })` without `useShallow`        | Fails in Zustand 5 with `The result of getServerSnapshot should be cached`.    |

Keep invoice status in server data. When selection applies only to visible rows, clear it or intersect it with the new rows when the filter changes.

## 5. Next.js specifics

### 5.1 Never a module-level store

A store that `create()` builds at module level is shared by every request the server handles. If a Client Component writes to it while it renders on the server, one visitor's state reaches the next visitor's HTML. A store created per provider cannot leak this way. The provider pattern also accepts server values as `initState`, and a `key` can reset it.

### 5.2 Server Components cannot use the hook

A Server Component that calls `useSelectionStore` fails with `Attempted to call useSelectionStore() from the server`, in dev and at the prerender step of `next build`. Lint does not catch it. Pass serializable props from the Server Component to a Client Component instead. If those props need a session or another runtime value, resolve them under `<Suspense>`, as in the `Init` example above.

### 5.3 State outlives navigation

With Cache Components, which `apps/dashboard/next.config.ts` enables, Next.js hides a page on navigation with React `<Activity>` instead of unmounting it. State and DOM state stay. Next.js preserves up to 3 routes and evicts the oldest. The placement of a provider decides what survives:

| Setup                                                       | Behavior                                                             |
| ----------------------------------------------------------- | -------------------------------------------------------------------- |
| Provider in a shared route layout                           | One store serves all child routes and keeps its state between them.  |
| Provider inside each page                                   | Each page keeps its own store. Leaving a page does not reset it.     |
| Provider inside each page, keyed by `useRouter().bfcacheId` | A push or replace navigation resets it. Back and forward restore it. |

If a store must start fresh, pick the first option that fits:

1. Reset it in an event handler, such as `onSubmit`.
2. Derive a `key` from your data, such as a draft ID.
3. Key the subtree by `bfcacheId`. Use this one last. It exists mainly for migrations. The `useRouter` from `@/i18n/navigation` exposes it, and lint bans `useRouter` from `next/navigation`.

```tsx
"use client"

import { Fragment } from "react"

import { useRouter } from "@/i18n/navigation"

export function ResetOnPush({ children }: { children: React.ReactNode }) {
  const { bfcacheId } = useRouter()
  return <Fragment key={bfcacheId}>{children}</Fragment>
}
```

Hidden routes stay in the document with `display: none`. End-to-end selectors must check visibility, and elements need `useId` for unique IDs, because two hidden pages can otherwise reuse one ID.

State also survives a change of user. `signOutAction` clears the session and redirects to sign-in, but a store in a preserved route keeps its values. Key a user-scoped subtree by the user ID, for example `<SelectionStoreProvider key={session.userId}>`, or reload the page at sign-out. Include the user ID in the `name` of a persisted store. See [authentication](authentication.md) for the session.

See `app/guides/preserving-ui-state.md` in the installed Next.js docs (`apps/dashboard/node_modules/next/dist/docs/`) for dropdowns, dialogs, and native popovers.

### 5.4 Hydration

The server and the client must render the same first output. Common causes of a mismatch are `typeof window` checks in render and browser-only APIs read during render. Reading through `useStore` is safe: it passes `getInitialState()` as the server snapshot, and React also uses that value while it hydrates. Do not call `store.getState()` during render, because it bypasses that snapshot.

<a name="6-middleware"></a>

## 6. Persistence and middleware

Persist a setting only when a user expects it to survive a reload, such as table density. Keep selection transient and keep credentials out of browser storage. Write the middleware chain inline on the combined store, with `devtools` outermost:

```ts
createStore<Store>()(
  devtools(
    persist((set, _get, store) => ({/* state and actions */}), {
      name: `invoices-view:${userId}`,
      version: 1,
      partialize: (s) => ({ density: s.density }),
    }),
    { name: "invoices-view" }
  )
)
```

- `persist` writes JSON to `localStorage`. The storage is resolved lazily, so it does not throw during server rendering. Add `version` and a `migrate` function before you change the stored shape. Without `migrate`, a stored entry with another version is ignored and logged as an error.
- The persisted value replaces the server `initState` after hydration unless a `merge` function says otherwise. The first paint shows the server value, then the persisted one.
- Default storage does no validation. Pass a `PersistStorage` that parses the entry with Zod when the stored data can be old or edited by hand.
- `devtools` connects to the Redux DevTools browser extension. It reads `window.__REDUX_DEVTOOLS_EXTENSION__` and does nothing without it. Leave it out when nobody uses the extension.
- `immer` needs `immer` as a direct dependency. A `Map` or a `Set` draft needs `enableMapSet()`.

## 7. Testing

Test the factory, not a global store. Each test builds its own store with `createSelectionStore(init)`, so no reset mock is needed. The dashboard's Vitest runs in the `node` environment with no DOM library, and `vitest.config.ts` sets `oxc: { jsx: { runtime: "automatic" } }` for TSX.

```ts
// features/invoices/__tests__/store.test.ts
import { expect, it } from "vitest"

import { createSelectionStore } from "../store"

it("toggles an ID and clears back to the initial state", () => {
  const store = createSelectionStore()
  store.getState().toggle("inv_1")
  expect(store.getState().selectedIds.has("inv_1")).toBe(true)
  store.getState().clear()
  expect(store.getState().selectedIds.size).toBe(0)
})
```

- Two stores from the same factory do not share state.
- Render the provider with `renderToString` from `react-dom/server` and confirm that the first HTML shows the `initState` values.
- Confirm that the hook throws outside the provider.
- Confirm that refreshed rows keep the selection by ID, and that a changed filter resets it as intended.
- Confirm that a different signed-in user gets a fresh selection.

## 8. Anti-patterns

| Do not                                                             | Do instead                                                          |
| ------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Export `create(...)` at module level and write to it on the server | Use a factory and a provider.                                       |
| Call the store hook in a Server Component                          | Pass props. Stores are client-only.                                 |
| Copy server records or URL filters into a store                    | Read the query and the URL. Store selected IDs.                     |
| Store a page-local value only to survive navigation                | Use `useState`. Cache Components preserves it.                      |
| Assume a page-level provider resets when you leave the route       | Reset explicitly, derive a key from data, or key by `bfcacheId`.    |
| Keep user-scoped state without a user key                          | Key by user ID or reload at sign-out.                               |
| Return a fresh object, array, or function from a selector          | Use one selector per value, or `useShallow`.                        |
| Mutate state, or call `set(next, true)` to change one field        | Return a new object. Use `set({ field })`.                          |
| Put middleware inside a slice, or wrap `devtools` in `immer`       | Write the chain inline on the combined store, `devtools` outermost. |
| Persist untrusted or changing data with the default storage        | Validate with a Zod `PersistStorage`. Set `version` and `migrate`.  |
| Import another feature's store                                     | Compose in `app/`.                                                  |
| Mount a provider in the root layout "just in case"                 | Mount it at the lowest common ancestor.                             |

## 9. Checklist

- [ ] A store is justified: the state is client-only, several distant client components share it, and it is neither server data nor URL state nor page-local.
- [ ] `features/<name>/store.ts` exports a factory. No module-level store exists, and the file has no `"use client"` or server imports.
- [ ] The provider creates the store once with `useState(() => create...(initState))`, and the hook throws outside the provider.
- [ ] `app/` mounts the provider as deep as possible, and server values arrive as `initState` props.
- [ ] No Server Component reads the store.
- [ ] Every read uses one selector per value or `useShallow`.
- [ ] Updates never mutate state.
- [ ] Page-level stores have a reset plan, and user-scoped stores are keyed by user ID.
- [ ] Server Actions verify permissions before they write. They do not trust the selected IDs a client sends.
- [ ] Each test builds a fresh store.

## 10. Sources and verification

The Next.js behavior comes from `app/guides/preserving-ui-state.md`, `app/api-reference/functions/use-router.md` (`bfcacheId`), and `app/getting-started/server-and-client-components.md` in the Next.js docs that ship with the installed package. The Zustand rules come from the Zustand documentation for version 5, in particular the Next.js guide and the `persist`, `devtools`, and `useShallow` pages.

The store, provider, and `useShallow` selector in sections 3 and 4 type-check against Zustand 5 and React 19. They are not part of the dashboard, so no dashboard test exercises them.
