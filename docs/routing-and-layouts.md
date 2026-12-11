---
title: Routing and layouts
description: Route segments, layouts, parallel and intercepting routes.
group: architecture
---

# Routing, layouts, and route segments

The dashboard owns authenticated routes. The public site owns public pages. See [internationalization](internationalization.md) for locale prefixes and [data fetching](data-fetching.md) for request-time rendering.

## 1. The App Router segment hierarchy

A layout wraps the template and the content of its segment. An error boundary catches errors in child content. A loading boundary wraps the page and nested segments. Each boundary has its own scope, so the order and location of files matter.

<a name="11-layouttsx-vs-templatetsx"></a>

### 1.1 Layouts and templates

| File           | Behavior                                                        | Use                                               |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------- |
| `layout.tsx`   | Persists while navigating between child segments that share it. | Keep the shell and navigation mounted.            |
| `template.tsx` | Remounts its subtree when the relevant segment key changes.     | Reset state tied to that segment when it changes. |

Keep authorization next to the data. A shared layout can stay mounted when the page changes.

## 2. Route groups `(folder)`

A folder in parentheses organizes routes without adding a URL segment. Use a sign-in group without dashboard chrome and a dashboard group with the shared shell. Keep a common locale layout when the groups share providers. Navigating between separate root layouts reloads the page.

## 3. Parallel routes `@slot`

<a name="31-mental-model--slot-convention"></a>

### 3.1 Slot convention

A folder such as `@preview` passes a named slot to its parent layout beside `children`. The slot name does not appear in the URL.

<a name="32-key-architectural-benefits"></a>

### 3.2 Independent rendering

Use slots when regions need independent route state, loading UI, or error boundaries. For example, an invoice list and an invoice preview can stay in the same layout while their content changes. For two regions that share the same navigation state, use sibling components and Suspense boundaries.

### 3.3 The `default.tsx` fallback rule

On client navigation, Next.js can keep an unmatched slot's last active page. On a full load, it renders the unmatched slot's `default.tsx` or a 404 when no fallback exists. Add a fallback to each slot that can be unmatched, including the implicit `children` slot when applicable. Return `null` when the region should be empty.

<a name="4-intercepting-routes--shareable-modals"></a>

## 4. Intercepting routes and shareable modals

### 4.1 Matching conventions

| Prefix     | Segment matched   |
| ---------- | ----------------- |
| `(.)`      | Same level        |
| `(..)`     | One level up      |
| `(..)(..)` | Two levels up     |
| `(...)`    | From the app root |

Count URL segments. Skip route groups and slot folders.

### 4.2 The deep-linked modal pattern

For an invoice detail modal, keep a canonical detail page at `invoices/[id]/page.tsx`. Add an intercepting route inside a modal slot under the parent layout. A client navigation from the list can then open invoice details in the slot. Opening or reloading the same URL renders the canonical page.

### 4.3 Closing the intercepted modal

Use `router.back()` to close a modal opened from the list. If an explicit link goes to the list, give the slot a matching route that returns `null`. The slot's `default.tsx` handles unmatched full loads.

<a name="5-dynamic-segments--static-generation"></a>

## 5. Dynamic segments and static generation

### 5.1 Route parameter conventions

Use `[id]` for one segment, such as an invoice ID. Use `[...parts]` to match one or more remaining segments. Use `[[...parts]]` when the parent path also matches.

<a name="52-nextjs-16-asynchronous-params--searchparams"></a>

### 5.2 Asynchronous `params` and `searchParams`

Pages receive `params` and `searchParams` as promises. Pass the promise to the component that needs it and resolve it under `<Suspense>` if its value arrives at request time. See [request-time data](data-fetching.md#44-request-time-data).

### 5.3 `generateStaticParams()`

Return known path parameters for routes that can be generated ahead of time. Locale values are known at build time. Signed-in invoice IDs depend on the caller and are read during the request.

<a name="6-error-boundaries--not-found-conventions"></a>

## 6. Error boundaries and not-found conventions

### 6.1 Granular `error.tsx`

An `error.tsx` is a Client Component. Use its `retry()` prop to retry the failed children. Keep the error copy generic. Server logs can record the incident details.

### 6.2 `global-error.tsx`

Use a global boundary to handle an error in the root layout. Supply `<html>` and `<body>` because the global boundary replaces the failed root layout.

### 6.3 Semantic status boundaries

Use `notFound()` for missing records. If the app enables `authInterrupts`, `forbidden()` and `unauthorized()` can render their page boundaries. Once streaming starts, the response keeps the status already sent. API Route Handlers set the actual JSON status via [the API error flow](data-fetching.md#74-route-handlers).

### 6.4 Scoped areas and the breadcrumb

Use route labels from `config/navigation.ts` for the sidebar and breadcrumb. Filter navigation by permission. If a breadcrumb includes an invoice number, share the authorized request-scoped query with the details page. Keep the request-time crumb under a boundary so the shell can render first.

<a name="7-metadata-seo--opengraph"></a>

## 7. Metadata, SEO, and Open Graph

### 7.1 Dynamic metadata `generateMetadata`

Export `metadata` for fixed values. Use `generateMetadata` for localized or data-dependent values. Keep sensitive invoice data out of metadata. Share the same query if both the page and metadata need safe data from it.

### 7.2 Programmatic `sitemap.ts` (`/sitemap.xml`)

Publish public URLs and their language variants from the public app's sitemap. Use the production site origin in the generated entries.

### 7.3 Programmatic `robots.ts` (`/robots.txt`)

Use the public site's robots rules to point crawlers to its sitemap. Leave authenticated URLs out of indexing and enforce access through the DAL.

### 7.4 Dynamic social share images `next/og`

Use `ImageResponse` from `next/og` in an `opengraph-image.tsx` file for public pages that need custom cards. Supply alt text and a stable image size.
