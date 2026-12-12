---
title: Routing and layouts
description: Route segments, layouts, parallel and intercepting routes.
---

# Routing, layouts, and route segments

The dashboard owns authenticated routes. The public site owns public pages. Both apps put every page under `app/[locale]/`. See [internationalization](internationalization.md) for locale prefixes and [data fetching](data-fetching.md) for request-time rendering.

The dashboard uses layouts, route groups, error boundaries, a catch-all route, and `proxy.ts`. It does not use `template.tsx`, parallel routes, or intercepting routes. Sections 1, 3, and 4 explain the conventions so you can add them with the right rules. Code labeled "pattern; not in the repo" is a sketch with placeholder names.

## 1. The App Router segment hierarchy

Next.js nests the special files of a segment in a fixed order. Outermost first:

```
layout.tsx          shell that persists across child navigations
  template.tsx      remounts on navigation (optional)
    error.tsx       catches errors in the children below it
      loading.tsx   Suspense fallback for page.tsx and nested segments
        not-found.tsx
          page.tsx
```

An error boundary does not catch an error thrown by the layout of its own segment. That error goes to the boundary of the parent segment. Each boundary has its own scope, so the location of the file matters.

The dashboard's `app/[locale]/` folder holds the root layout, `error.tsx`, `not-found.tsx`, and `forbidden.tsx`. `app/global-error.tsx` sits above it. The `(dashboard)` group adds its own `layout.tsx` and `loading.tsx`.

<a name="11-layouttsx-vs-templatetsx"></a>

### 1.1 Layouts and templates

| File           | Behavior                                                        | Use                                               |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------- |
| `layout.tsx`   | Persists while navigating between child segments that share it. | Keep the shell and navigation mounted.            |
| `template.tsx` | Remounts its subtree when the relevant segment key changes.     | Reset state tied to that segment when it changes. |

A layout keeps its React state, DOM state such as scroll position and input focus, and its effects across navigation between child routes. A template creates a fresh instance on every navigation. It resets `useState`, resets input values, and runs `useEffect` again.

Use a layout for the application shell, navigation, and persistent state. Use a template for page-enter animations, page view tracking, or a form reset when a step changes. The dashboard has no template. This sketch fades each page in:

```tsx
// app/[locale]/(dashboard)/template.tsx (pattern; not in the repo)
export default function DashboardTemplate({
  children,
}: {
  children: React.ReactNode
}) {
  return <div className="animate-in duration-200 fade-in">{children}</div>
}
```

Keep authorization next to the data. A shared layout stays mounted when the page changes, so a check in a layout does not run again for each page. The dashboard layout reads the session only inside `DashboardNav`, which sits under its own boundary:

```tsx
// app/[locale]/(dashboard)/layout.tsx
/** Bare frame: the nav streams in under its own boundary because it reads the session. */
export default function DashboardLayout({
  children,
}: LayoutProps<"/[locale]">) {
  return (
    <div className="grid gap-4 p-4">
      <Suspense fallback={<Skeleton className="h-6 w-full" />}>
        <DashboardNav />
      </Suspense>
      <LocaleSwitch />
      <main>{children}</main>
    </div>
  )
}
```

`LayoutProps` and `PageProps` are global helper types that Next.js generates from the route tree. `PageProps<"/[locale]/invoices">` types `params` and `searchParams` for that route.

## 2. Route groups `(folder)`

A folder in parentheses organizes routes without adding a URL segment. The dashboard has two groups under the one root layout, `app/[locale]/layout.tsx`:

| Group                      | Routes                            | Layout                                                |
| -------------------------- | --------------------------------- | ----------------------------------------------------- |
| `app/[locale]/(auth)`      | `/sign-in`                        | Centered content with a locale switch. No navigation. |
| `app/[locale]/(dashboard)` | `/`, `/invoices`, `/invoices/new` | Navigation, locale switch, and the page.              |

`app/[locale]/(dashboard)/invoices/page.tsx` serves `/invoices`. The group name never appears in the URL. A group can also hold files that are not routes, such as `_components/dashboard-nav.tsx`. A folder that starts with an underscore is private and never becomes a route.

The root layout renders `<html>` and `<body>`, validates the locale, and mounts the `NextIntlClientProvider`. Keep a single root layout when groups share providers.

> Navigating between routes that have different root layouts reloads the whole page.

## 3. Parallel routes `@slot`

<a name="31-mental-model--slot-convention"></a>

### 3.1 Slot convention

A folder such as `@preview` passes a named slot to its parent layout beside `children`. The slot name does not appear in the URL. The folder `children` is an implicit slot for `page.tsx`.

```
app/[locale]/(dashboard)/invoices/
  layout.tsx
  page.tsx           # implicit slot: children
  @preview/
    page.tsx
    loading.tsx      # its own streaming fallback
    error.tsx        # its own error boundary
    default.tsx      # fallback for a full page load
```

```tsx
// app/[locale]/(dashboard)/invoices/layout.tsx (pattern; not in the repo)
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

Use slots when regions need independent route state, loading UI, or error boundaries.

- Each slot streams on its own. If `@preview` is slow, its `loading.tsx` shows while `children` is already interactive.
- A crash in `@preview` is caught by its own `error.tsx`. The rest of the layout keeps working.
- A client navigation inside `@preview` re-renders only that slot. The sibling regions keep their DOM state.

For two regions that share the same navigation state, use sibling components with their own `<Suspense>` boundaries instead. The invoices page does this for its header and its list. A slot adds a route tree that you must keep matched.

### 3.3 The `default.tsx` fallback rule

On a client navigation, Next.js keeps the last active page of an unchanged slot. On a full load or a refresh, it cannot recover that page. It renders the slot's `default.tsx`. A named slot that can be unmatched needs a `default.tsx`, and the build fails if it is missing. Add a fallback to the implicit `children` slot too when applicable. Return `null` when the region should be empty, or call `notFound()` to answer `404` for an unmatched slot:

```tsx
// app/[locale]/(dashboard)/invoices/@preview/default.tsx (pattern; not in the repo)
export default function PreviewDefault() {
  return null
}
```

<a name="4-intercepting-routes--shareable-modals"></a>

## 4. Intercepting routes and shareable modals

An intercepting route loads another route inside the current layout while the URL changes to the other route's URL.

### 4.1 Matching conventions

| Prefix     | Segment matched   |
| ---------- | ----------------- |
| `(.)`      | Same level        |
| `(..)`     | One level up      |
| `(..)(..)` | Two levels up     |
| `(...)`    | From the app root |

Count URL segments. Skip route groups and slot folders. The prefix matches route segments, not folders on disk, so `@modal` does not count as a level.

### 4.2 The deep-linked modal pattern

Clicking an invoice in the list opens a modal over the list and changes the URL to `/invoices/[id]`. Reloading or sharing that URL renders the full invoice page. Keep a canonical detail page at `invoices/[id]/page.tsx`. Add an intercepting route inside a modal slot under the parent layout:

```
app/[locale]/(dashboard)/invoices/
  page.tsx                  # list
  [id]/
    page.tsx                # canonical full-page detail
  @modal/
    default.tsx             # returns null while no modal is open
    (.)[id]/
      page.tsx              # the intercepted modal
```

```tsx
// app/[locale]/(dashboard)/invoices/@modal/(.)[id]/page.tsx (pattern; not in the repo)
export default function InvoiceModalPage({
  params,
}: PageProps<"/[locale]/invoices/[id]">) {
  return (
    <InvoiceDialog>
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        {params.then(({ id }) => (
          <InvoiceDetail id={id} />
        ))}
      </Suspense>
    </InvoiceDialog>
  )
}
```

`InvoiceDialog` and `InvoiceDetail` are placeholder names. The dashboard has no invoice detail route yet. Build the dialog on `@workspace/ui/components/dialog`, and keep the detail data in a feature query that checks `invoices:read`. The modal reads `params` under `<Suspense>`, as [request-time data](data-fetching.md#44-request-time-data) requires.

### 4.3 Closing the intercepted modal

Call `router.back()` to close a modal opened from the list. Use `useRouter` from `@/i18n/navigation` so the locale stays correct. If an explicit link goes to the list, give the slot a matching route that returns `null`. The slot's `default.tsx` handles unmatched full loads.

<a name="5-dynamic-segments--static-generation"></a>

## 5. Dynamic segments and static generation

### 5.1 Route parameter conventions

| Folder              | Matches                                | Example URL             |
| ------------------- | -------------------------------------- | ----------------------- |
| `invoices/[id]`     | One segment                            | `/invoices/inv_123`     |
| `docs/[...parts]`   | One or more remaining segments         | `/docs/a/b/c`           |
| `docs/[[...parts]]` | Zero or more. The parent also matches. | `/docs` and `/docs/a/b` |

The locale is one such segment: `app/[locale]/`. Both apps also have a catch-all, `app/[locale]/[...rest]/page.tsx`. Its page calls `notFound()`, so an unmatched path renders `not-found.tsx` inside the locale layout with the right language and chrome:

```tsx
// app/[locale]/[...rest]/page.tsx
/** An unmatched path renders `not-found.tsx` inside the locale layout. */
export default function CatchAll() {
  notFound()
}
```

<a name="52-nextjs-16-asynchronous-params--searchparams"></a>

### 5.2 Asynchronous `params` and `searchParams`

Pages receive `params` and `searchParams` as promises. Await them in an async Server Component. Do not await them at the top of a page whose static shell you want to keep. Pass the promise down and resolve it under `<Suspense>`. See [request-time data](data-fetching.md#44-request-time-data).

The invoices page passes `searchParams` to `InvoiceList` and awaits it there:

```tsx
// app/[locale]/(dashboard)/invoices/page.tsx
;<Suspense fallback={<Skeleton className="h-64 w-full" />}>
  <InvoiceList searchParams={searchParams} />
</Suspense>

async function InvoiceList({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/invoices">["searchParams"]
}) {
  const status = parseStatusFilter((await searchParams).status)
  // ...
}
```

You can also unwrap a promise inline with `params.then(...)` inside the boundary, or with `use()` in a Client Component. An awaited `params` at the top of a dynamic page leaves the shell empty, and a locked navigation never commits.

### 5.3 `generateStaticParams()`

Return known path parameters for routes that Next.js can generate ahead of time. Locale values are known at build time, so the root layout of each app returns them. Signed-in invoice IDs depend on the caller and are read during the request, so no invoice route lists them.

```tsx
// app/[locale]/layout.tsx
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}
```

The layout then validates the value and calls `notFound()` when it is not a known locale:

```tsx
const { locale } = await params
if (!hasLocale(routing.locales, locale)) notFound()
```

## 6. Error boundaries and not-found conventions

### 6.1 Granular `error.tsx`

An `error.tsx` is a Client Component. It receives a `retry()` prop. Call it to re-fetch and re-render the failed children. If that succeeds, the result replaces the fallback. Keep the error copy generic. Server logs record the incident details, so a message from a backend error never reaches the browser.

```tsx
// app/[locale]/error.tsx
"use client"

/** Generic copy on purpose: details stay in the server log. */
export default function ErrorBoundary({ retry }: { retry: () => void }) {
  const t = useTranslations("errors")
  return (
    <main className="grid min-h-svh place-content-center gap-4 p-6 text-center">
      <h1 className="text-xl font-medium">{t("title")}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <Button variant="outline" onClick={() => retry()}>
        {useTranslations("common.actions")("retry")}
      </Button>
    </main>
  )
}
```

Add an `error.tsx` deeper in the tree when one area should fail without replacing the whole page. An area boundary keeps the layout above it on screen. For a failure that concerns one component, wrap that component with `catchError` from `next/error`.

### 6.2 `global-error.tsx`

`app/[locale]/error.tsx` does not catch an error thrown by the root layout. `app/global-error.tsx` does. It replaces the failed root layout, so it supplies its own `<html>` and `<body>`. The locale provider is part of the failed layout, so the copy is fixed:

```tsx
// app/global-error.tsx
"use client"

/** Replaces the root layout when it fails, so it has no messages provider: its copy is fixed. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <main style={{ padding: "2rem", textAlign: "center" }}>
          <h1>Something went wrong</h1>
          <button type="button" onClick={() => retry()}>
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
```

### 6.3 Semantic status boundaries

| Call             | Renders            | Status |
| ---------------- | ------------------ | ------ |
| `notFound()`     | `not-found.tsx`    | 404    |
| `forbidden()`    | `forbidden.tsx`    | 403    |
| `unauthorized()` | `unauthorized.tsx` | 401    |

`forbidden()` and `unauthorized()` need `experimental.authInterrupts`, which `apps/dashboard/next.config.ts` enables. The dashboard calls `forbidden()` in `requirePermission` and ships `app/[locale]/forbidden.tsx`. It does not use `unauthorized()`, because a missing session redirects to `/auth/expired`.

Once streaming starts, the response keeps the status already sent. A `notFound()` inside a streamed boundary renders the page but the status stays `200`. Run checks that must set a real status before any `<Suspense>`, or in `proxy.ts`. API Route Handlers set the actual JSON status through [the API error flow](data-fetching.md#74-route-handlers).

### 6.4 Gates, navigation, and the breadcrumb

The sidebar and the page both read `config/navigation.ts`. It lists the items and the permission each one needs. `navigationFor(roles)` filters them. Hiding a link is not protection, because each query and action checks the permission again:

```ts
// config/navigation.ts
const NAV_ITEMS: readonly NavItem[] = [
  { id: "home", href: HOME_PATH },
  { id: "invoices", href: INVOICES_PATH, permission: "invoices:read" },
]

export function navigationFor(roles: readonly string[]): NavItem[] {
  return NAV_ITEMS.filter(
    (item) => !item.permission || can(roles, item.permission)
  )
}
```

To add a protected area:

1. Add its prefix to `PROTECTED_PREFIXES` in `config/routes.ts`. `proxy.ts` then redirects signed-out visitors to sign-in.
2. Add a `NavItem` to `NAV_ITEMS`, with a `permission` if the area needs one. Add the `id` to the `NavItem` union and a label under `nav` in `messages/<locale>/layout.json`.
3. Create the routes under `app/[locale]/(dashboard)/<area>/`.
4. Check the permission in the query or action, with `requirePermission`.

Pages that only some roles may use render a gate next to the content, under `<Suspense>`. `invoices/new/page.tsx` shows the pattern. A viewer who types the URL gets `forbidden.tsx` instead of a form that the action would refuse:

```tsx
// app/[locale]/(dashboard)/invoices/new/page.tsx
;<Suspense fallback={<Skeleton className="h-64 max-w-md" />}>
  <WriteGate />
</Suspense>

/** A viewer reaches the form's URL by hand: render forbidden.tsx instead of a form the action would refuse. */
async function WriteGate() {
  await requirePermission("invoices:write")
  return <InvoiceForm action={createInvoiceAction} />
}
```

The title renders in the shell and only the gate waits for the session. The gate improves the page, but the action still authorizes, because a Server Action is a public endpoint.

The dashboard has no breadcrumb. If you add one, derive its labels from the same navigation data, filter it by permission, and keep any crumb that needs request-time data, such as an invoice number, under its own boundary. Share the authorized request-scoped query with the detail page so the read runs once.

## 7. Proxy and route protection

`proxy.ts` runs before routing on every path that the matcher includes. It skips static assets and any path with a dot. In the dashboard it does three things in order:

1. It refreshes the session, so Server Components see fresh tokens. This is the only place that refreshes tokens.
2. It redirects signed-out visitors away from protected paths and signed-in visitors away from the sign-in page. `isProtectedPath` in `config/routes.ts` defines the protected paths.
3. It hands everything else to next-intl for locale routing. Unprefixed paths are English, and `/vi/...` is Vietnamese.

`/auth/*` and `/api/*` are not localized. They run through the proxy only for the session refresh. The proxy also adds the `Content-Security-Policy` header to every response. The proxy redirect is an optimistic check. Real authorization lives in the DAL, next to the data. See [authentication](authentication.md).

<a name="7-metadata-seo--opengraph"></a>

## 8. Metadata, SEO, and Open Graph

### 8.1 Dynamic metadata `generateMetadata`

Export `metadata` for fixed values. Use `generateMetadata` for localized or data-dependent values. Keep sensitive invoice data out of metadata, because metadata is also sent to crawlers and link previews. If a page and its metadata both need safe data from one query, share the same query so Next.js deduplicates the read.

The dashboard layout builds a localized title template:

```tsx
// apps/dashboard/app/[locale]/layout.tsx
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common")
  return { title: { default: t("appName"), template: `%s | ${t("appName")}` } }
}
```

A public page builds its metadata through `pageMetadata` in `apps/web/lib/seo.ts`. It sets the title, description, canonical URL, `hreflang` alternates, Open Graph, and Twitter card in one place:

```tsx
// apps/web/app/[locale]/about/page.tsx
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "about.meta" })
  return pageMetadata({
    locale,
    path: "/about",
    title: t("title"),
    description: t("description"),
  })
}
```

The public layout sets `metadataBase` from `site.url`, which makes relative canonical and `hreflang` links absolute. It also inlines Organization JSON-LD. `jsonLd()` escapes `<` so no string can close the script tag.

### 8.2 Programmatic `sitemap.ts` (`/sitemap.xml`)

The public app publishes every navigation page in every language, each with its `hreflang` alternates, from `apps/web/app/sitemap.ts`:

```ts
// apps/web/app/sitemap.ts
export default function sitemap(): MetadataRoute.Sitemap {
  return site.nav.flatMap(({ href }) =>
    routing.locales.map((locale) => ({
      url: `${site.url}${localized(href, locale)}`,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(hreflangPaths(href)).map(([lang, path]) => [
            lang,
            `${site.url}${path}`,
          ])
        ),
      },
    }))
  )
}
```

Add a page to `site.nav` in `apps/web/config/site.ts` and it appears in the sitemap in both languages. The entries use the production origin from `site.url`.

### 8.3 Programmatic `robots.ts` (`/robots.txt`)

`apps/web/app/robots.ts` allows all crawlers and points them to the sitemap. The dashboard ships no `robots.ts` and no sitemap. Its pages sit behind sign-in, and the DAL enforces access. If you expose any dashboard URL publicly, add a `robots.ts` there that disallows the authenticated paths.

### 8.4 Dynamic social share images `next/og`

Neither app ships an `opengraph-image.tsx`. For a public page that needs a custom card, add an `opengraph-image.tsx` next to its `page.tsx`. Export `alt`, `size`, and `contentType`, and return an `ImageResponse` from `next/og`:

```tsx
// apps/web/app/[locale]/about/opengraph-image.tsx (pattern; not in the repo)
import { ImageResponse } from "next/og"

export const alt = "About"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        padding: 60,
        fontSize: 64,
        background: "#09090b",
        color: "white",
      }}
    >
      About
    </div>,
    size
  )
}
```

`ImageResponse` supports flexbox and a subset of CSS. `display: grid` does not work. Supply alt text and a stable image size.
