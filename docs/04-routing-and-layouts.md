---
title: Routing and layouts
description: Route segments, layouts, parallel and intercepting routes.
---

# Routing, layouts, and route segments

Use `apps/dashboard` for authenticated pages and `apps/web` for the public site. Both apps put localized pages under `app/[locale]/`. See [internationalization](06-internationalization.md) for language prefixes.

> The dashboard offers an invoice API at `/api/invoices`. All invoice pages, slots, and dialogs below illustrate a proposed extension. Neither app currently uses parallel routes, intercepting routes, or templates.

## 1. The App Router segment hierarchy

A segment represents part of a route. The dashboard root layout at `app/[locale]/layout.tsx` validates the language and wraps each page in `NextIntlClientProvider`.

A child page renders inside the layout. An optional template wraps the page inside that layout. The segment's `error.tsx` catches errors in its descendants. Errors in the segment's own layout reach the parent boundary.

Keep static content visible. Wrap only the component that waits for request data in `<Suspense>`. Never add `loading.tsx` or a page-wide loading state.

<a name="11-layouttsx-vs-templatetsx"></a>

### 1.1 Layouts and templates

Choose a file based on which state should survive navigation.

| File           | Behavior                                                        | Use                                               |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------- |
| `layout.tsx`   | Persists while navigating between child segments that share it. | Keep the shell and navigation mounted.            |
| `template.tsx` | Remounts its subtree when the relevant segment key changes.     | Reset state tied to that segment when it changes. |

For example, a template can reset a form when the user moves to another segment. A layout keeps shared navigation mounted across those changes.

Keep authorization close to each data read. A shared layout can stay mounted during navigation, so a layout check can miss later page changes.

Next.js generates `LayoutProps` and `PageProps` from the route tree. Use `PageProps<"/[locale]">` for the home page.

## 2. Route groups `(folder)`

Parentheses group files without changing the URL. The dashboard uses two groups under the same locale layout.

| Page under `app/[locale]/` | English path | Behavior                                                                                   |
| -------------------------- | ------------ | ------------------------------------------------------------------------------------------ |
| `(auth)/sign-in/page.tsx`  | `/sign-in`   | The placeholder displays the translated dashboard heading.                                 |
| `(dashboard)/page.tsx`     | `/`          | The page displays the heading and runs `SessionCheck` inside `<Suspense fallback={null}>`. |

Keep a single root layout when groups share providers. Navigation between different root layouts reloads the page.

## 3. Parallel routes `@slot`

<a name="31-mental-model--slot-convention"></a>

### 3.1 Slot convention

A folder such as `@preview` passes a named slot to its parent layout beside `children`. The slot name does not appear in the URL. The layout receives `page.tsx` through the implicit `children` slot.

```
app/[locale]/(dashboard)/invoices/
  layout.tsx
  page.tsx           # implicit slot: children
  @preview/
    page.tsx
    error.tsx        # its own error boundary
    default.tsx      # fallback for a full page load
```

```tsx
// app/[locale]/(dashboard)/invoices/layout.tsx (proposed example)
export default function InvoicesLayout({
  children,
  preview,
}: {
  children: React.ReactNode
  preview: React.ReactNode
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section>{children}</section>
      <aside>{preview}</aside>
    </div>
  )
}
```

<a name="32-key-architectural-benefits"></a>

### 3.2 Independent rendering

Use a slot when the preview needs its own route state. A local `<Suspense>` boundary can display a preview fallback while the list remains visible. A slot's `error.tsx` can handle a preview failure independently.

If the two regions share navigation state, use sibling components with local boundaries. Slots at the same level share a rendering mode. A dynamic slot makes its siblings dynamic too.

### 3.3 The `default.tsx` fallback rule

During client navigation, Next.js preserves the active page of an unmatched slot. After a reload, it uses `default.tsx` because it cannot recover the previous page.

Provide `default.tsx` for each named slot that can be unmatched. Missing required defaults fail the build. Add a default for `children` when it can be unmatched too. Otherwise the unmatched implicit slot renders a 404 page.

Call `notFound()` to show a missing page. Return `null` to hide an empty preview.

```tsx
// app/[locale]/(dashboard)/invoices/@preview/default.tsx (proposed example)
export default function PreviewDefault() {
  return null
}
```

<a name="4-intercepting-routes--shareable-modals"></a>

## 4. Intercepting routes and shareable modals

An intercepting route loads another route inside the current layout while the URL changes to the other route's URL.

### 4.1 Matching conventions

Choose a prefix relative to the route that opens the dialog.

| Prefix     | Segment matched   |
| ---------- | ----------------- |
| `(.)`      | Same level        |
| `(..)`     | One level up      |
| `(..)(..)` | Two levels up     |
| `(...)`    | From the app root |

Count URL segments. Skip route groups and slot folders such as `@modal`.

### 4.2 The deep-linked modal pattern

In this proposed layout, a link from the list opens a dialog at `/invoices/inv_123`. Loading that address directly opens the full detail page.

```text
app/[locale]/(dashboard)/invoices/
	layout.tsx
	page.tsx
	[id]/page.tsx
	@modal/
		default.tsx
		page.tsx
		(.)[id]/page.tsx
```

Render `children` and `modal` in the layout. Keep the full detail view in `[id]/page.tsx`. Add a dialog component to `packages/ui` before rendering the intercepted detail in `@modal/(.)[id]/page.tsx`.

Read `params` under a local `<Suspense>` boundary. Have both views call a feature query that checks `invoices:read`.

### 4.3 Closing the intercepted modal

Use `useRouter` from `@/i18n/navigation` and call `router.back()` to return to the list. For an explicit link to the list, return `null` from `@modal/page.tsx`. Use `@modal/default.tsx` for unmatched slots on a full load.

<a name="5-dynamic-segments--static-generation"></a>

## 5. Dynamic segments and static generation

### 5.1 Route parameter conventions

Choose the folder syntax by the number of path segments a parameter accepts.

| Folder              | Matches                                | Example URL             |
| ------------------- | -------------------------------------- | ----------------------- |
| `invoices/[id]`     | One segment                            | `/invoices/inv_123`     |
| `docs/[...parts]`   | One or more remaining segments         | `/docs/a/b/c`           |
| `docs/[[...parts]]` | Zero or more. The parent also matches. | `/docs` and `/docs/a/b` |

Both apps use `[locale]` for one language code and `[...rest]` for unmatched paths.

<a name="52-nextjs-16-asynchronous-params--searchparams"></a>

### 5.2 Asynchronous `params` and `searchParams`

Pages receive `params` and `searchParams` as promises. For [request-time data](05-data-fetching.md#44-request-time-data), pass the promise into a child under `<Suspense>`. Await it there so the page heading can prerender.

For example, a proposed invoice page could pass `searchParams` to an async list component. Inside that component, use the existing `parseStatusFilter` helper.

```tsx
async function InvoiceList({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/invoices">["searchParams"]
}) {
  const status = parseStatusFilter((await searchParams).status)
  const rows = await getInvoices(status)
  return <InvoiceTable rows={rows} />
}
```

This example needs a new route, an authorized `getInvoices` query, and an `InvoiceTable` component. A Client Component can read a promise with React's `use` hook under the same boundary.

### 5.3 `generateStaticParams()`

Both root layouts list the known language codes at build time. Keep user-specific invoice identifiers out of this list.

```tsx
// app/[locale]/layout.tsx
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}
```

The layout rejects unsupported language codes.

```tsx
const { locale } = await params
if (!hasLocale(routing.locales, locale)) notFound()
```

## 6. Error boundaries and not-found conventions

### 6.1 Segment errors

The dashboard renders a short translated message in `error.tsx`. Keep backend details out of the response.

### 6.2 Root errors

`global-error.tsx` supplies its own HTML and body with plain text because the locale provider may have failed.

### 6.3 Semantic status boundaries

These calls select an error view and a status before streaming starts.

| Call             | Renders            | Status |
| ---------------- | ------------------ | ------ |
| `notFound()`     | `not-found.tsx`    | 404    |
| `forbidden()`    | `forbidden.tsx`    | 403    |
| `unauthorized()` | `unauthorized.tsx` | 401    |

The dashboard enables `experimental.authInterrupts` for `forbidden()` and `unauthorized()`. The `requirePermission` function calls `forbidden()` when a signed-in user lacks permission. A missing session redirects to `/auth/expired`. The dashboard does not use `unauthorized()`.

> After streaming begins, the response keeps the status that the server already sent. Use a [Route Handler](05-data-fetching.md#74-route-handlers) when an API caller needs an explicit JSON status.

### 6.4 Unmatched routes

Both catch-all pages call `notFound()` immediately. Only these two pages set `instant = false` because they never render a navigation target. Keep validation on for normal pages.

## 7. Proxy and route protection

The [dashboard proxy](../apps/dashboard/proxy.ts) skips framework assets and paths containing a dot. For matching requests, it sets the Content Security Policy header and handles routing.

1. `updateSession` checks whether the session needs a refresh.
2. Paths under `/auth/` and `/api/` skip page redirects and locale routing.
3. For pages, the proxy strips the locale prefix before checking [route configuration](../apps/dashboard/config/routes.ts). Signed-out visitors to the home page go to sign-in. Signed-in visitors to sign-in go home. Both redirects preserve the language.
4. For other pages, next-intl selects the localized route. The proxy copies refreshed cookies and cache headers to the resulting response.

The proxy checks navigation. The [data access layer](07-authentication.md) checks permissions before protected reads and writes.

<a name="7-metadata-seo--opengraph"></a>

## 8. Metadata, SEO, and Open Graph

The public site publishes metadata for search engine optimization (SEO) and link previews.

### 8.1 Dynamic metadata `generateMetadata`

Export `metadata` for fixed values. The dashboard layout sets the project name this way. Use `generateMetadata` for localized values. The public homepage passes its translated description to `pageMetadata` in `apps/web/lib/seo.ts`.

Keep private invoice data out of metadata. Crawlers and link previews can read it.

### 8.2 Programmatic `sitemap.ts` (`/sitemap.xml`)

`apps/web/app/sitemap.ts` lists the homepage in each supported language. Keep the alternate URLs in sync with `hreflangPaths` and use `site.url` as the origin.

### 8.3 Programmatic `robots.ts` (`/robots.txt`)

The [public robots file](../apps/web/app/robots.ts) allows crawlers and points them to the sitemap. The dashboard has no robots file or sitemap. Keep access checks in the data access layer.

### 8.4 Dynamic social share images `next/og`

Neither app defines a custom Open Graph image. For a public page that needs one, place `opengraph-image.tsx` beside `page.tsx`. Export `alt`, `size`, and `contentType`. Return an `ImageResponse` from `next/og`. Use a flex layout because the image renderer lacks grid support.
