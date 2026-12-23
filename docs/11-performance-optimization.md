---
title: Performance
description: Code splitting, lazy loading and Core Web Vitals.
---

# Frontend performance

Start with a slow route in `apps/dashboard` or `apps/web`. Record a browser performance trace and inspect the [bundle analyzer](#23-turbopack-bundle-analyzer). Repeat the measurement on the same route, device, and network after each change.

Both apps enable Cache Components and Partial Prefetching. See [data fetching](05-data-fetching.md) for server reads and [navigation tests](12-advanced-patterns.md#1-instant-navigation-and-regression-testing) for the content available before data arrives.

> The invoice preview, chart, menu, and detail page below are proposals. Neither app includes these components.

<a name="1-code-splitting--lazy-loading-lazy-loadingmd"></a>

## 1. Code splitting and lazy loading

### 1.1 Dynamic Client Components (`next/dynamic`)

Use `next/dynamic` to split an optional Client Component into a separate JavaScript file. To defer the download, render the component only when the user opens the panel.

```tsx
"use client"

import dynamic from "next/dynamic"

const InvoicePreview = dynamic(() => import("./invoice-preview"), {
  loading: () => <div className="h-96 w-full" aria-busy="true" />,
})

// A module that reads `window` or `document` when it is imported cannot run on the server.
const InvoiceChart = dynamic(() => import("./invoice-chart"), {
  ssr: false,
  loading: () => <div className="h-64 w-full" aria-busy="true" />,
})
```

> `ssr: false` works only in a Client Component. A Server Component that sets it fails the build.

A component that first renders after an interaction is not part of the server render. It does not need `ssr: false`. See `app/guides/lazy-loading.md` in the installed Next.js docs.

### 1.2 Interaction-based dynamic imports

For an optional export, import the exporter inside the click handler. The proposed feature would need a module that exports `writeInvoices`.

```tsx
async function exportToSheet() {
  const { writeInvoices } = await import("./invoice-export")
  await writeInvoices(invoices)
}
```

Compare initial download size with the delay on the first click. If users export on every visit, the extra request may slow down the task.

### 1.3 Offloading heavy compute to Server Components

If the browser only displays a result, compute it on the server. In a read-only invoice table, use `formatMoney` and `formatDate` from `apps/dashboard/i18n/format.ts`. Pass formatted text to interactive controls. Keep secrets and server dependencies in `server-only` modules. See [internationalization](06-internationalization.md#6-numbers-and-dates).

<a name="2-package-bundling--tree-shaking-optimization"></a>

## 2. Package bundling and tree shaking

<a name="21-optimizepackageimports-zero-barrel-overhead"></a>

### 2.1 `optimizePackageImports`

Import shared components through `@workspace/ui/components/*`. If the analyzer shows that an entry point imports unused modules, check the default optimization list first. The installed guide is `app/api-reference/config/next-config-js/optimizePackageImports.md` under `apps/dashboard/node_modules/next/dist/docs/`. Neither app sets `experimental.optimizePackageImports`.

### 2.2 Server external packages

The Docker images use `output: "standalone"`, which both apps enable when `BUILD_STANDALONE=1`. If a server dependency needs native Node.js resolution, check the default exclusions before adding it to `serverExternalPackages`. Test the standalone output with the required native files.

### 2.3 Turbopack bundle analyzer

Run the analyzer in the app that has the regression. It shows each route's modules and the import chain that pulled each one in. Check client and server results separately.

```sh
pnpm --filter dashboard exec next analyze
pnpm --filter dashboard exec next analyze --output --snapshot before
```

The first command starts a viewer on port 4000. The second writes a named snapshot to `.next/diagnostics/analyze` without serving it, so you can build again after a change and compare. A route that imports a heavy module from a feature barrel or a shared helper shows up as a long chain in the viewer.

<a name="3-preserving-ui-state-with-react-19-activity"></a>

## 3. Preserving UI state with React Activity

### 3.1 What is preserved automatically

Next.js can hide a route with React `<Activity>` when you leave it. State and form drafts can survive until Next.js removes the route. Hidden elements remain in the document. Use `useId` for label targets and check visibility in browser tests.

### 3.2 Resetting transient state on navigation

To preserve a draft while closing its menu, reset only the menu in a `useLayoutEffect` cleanup.

```tsx
"use client"

import { useLayoutEffect, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { useTranslations } from "next-intl"

export function RowActions() {
  const t = useTranslations("invoices")
  const [open, setOpen] = useState(false)

  // The cleanup runs before Activity hides the component.
  useLayoutEffect(() => {
    return () => setOpen(false)
  }, [])

  return (
    <div>
      <Button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {t("actions")}
      </Button>
      {open && <RowActionMenu />}
    </div>
  )
}
```

A native popover keeps its state in the DOM. Call `hidePopover()` in the same cleanup. A dialog that opens from a URL should derive its state from a search parameter, so a reload and Back restore it. See [client state](10-client-state.md#53-state-outlives-navigation).

### 3.3 Deliberate subtree reset via `bfcacheId`

Reset state in an event handler or key the component by its draft identifier. For migrations that need a fresh subtree on push or replace, see the [`bfcacheId` example](10-client-state.md#53-state-outlives-navigation).

## 4. Preventing flash before hydration

### 4.1 The problem

When browser and server time zones differ, the same timestamp can produce different dates. React expects the first client render to match the server output. Both apps set Coordinated Universal Time (UTC) in `i18n/request.ts`. The dashboard formatter also takes the active locale explicitly.

```ts
// apps/dashboard/i18n/request.ts
/** One time zone for server render and hydration; show a user's own zone only after hydration. */
const TIME_ZONE = "UTC"
```

```ts
// apps/dashboard/i18n/format.ts
export function formatDate(locale: string, iso: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(iso))
}
```

`i18n/__tests__/format.test.ts` asserts that `2026-12-31T23:30:00Z` formats as `Dec 31, 2026` whatever the time zone of the machine. Test your own formatting the same way, and run the dev server with `TZ` and `LANG` different from the browser to catch mismatches early.

### 4.2 The synchronous inline script pattern

Prefer a stable server value. If a local date must appear before the first paint, review `app/guides/preventing-flash-before-hydration.md` in the installed Next.js docs.

An inline script can update a single `<time>` element on a full page load. Read the timestamp from its `dateTime` attribute and assign the result to `textContent`. Keep untrusted values out of script source. Limit `suppressHydrationWarning` to the element that changes.

Test client navigation separately. A script inserted during navigation may never run. Check the dashboard's content security policy in `apps/dashboard/lib/csp.ts` before relying on inline scripts.

<a name="5-declarative-view-transitions-view-transitionsmd"></a>

## 5. Declarative view transitions

<a name="51-shared-element-morphing-thumbnail-to-hero"></a>

### 5.1 Shared element between list and detail

For an optional transition, give the list item and detail heading the same unique name. Include the invoice identifier to distinguish other rows.

```tsx
import { ViewTransition } from "react"

// On the list page: one per row
<ViewTransition name={`invoice-${invoice.id}`} share="morph" default="none">
	<span>{invoice.number}</span>
</ViewTransition>

// On the detail page: the same name
<ViewTransition name={`invoice-${invoice.id}`} share="morph" default="none">
	<h1>{invoice.number}</h1>
</ViewTransition>
```

`default="none"` stops each named element from crossfading on unrelated transitions. Keep the explicit `share` when you set it, or the pair stops morphing. The dashboard has no detail page yet, so nothing uses this today. Keep navigation usable without the animation, and honor `prefers-reduced-motion`. See `app/guides/view-transitions.md` in the installed Next.js docs.

<a name="6-core-web-vitals--asset-optimization"></a>

## 6. Core Web Vitals and asset optimization

### 6.1 `next/image` best practices

Measure Largest Contentful Paint (LCP) to identify the largest visible image or text block. If an image delays LCP, check its request timing and downloaded size. Reserve space to reduce Cumulative Layout Shift. If a click feels slow, inspect Interaction to Next Paint and the work in the handler.

For a responsive image, set `width` and `height`, or use `fill` inside a positioned container with a fixed aspect ratio. Match `sizes` to the actual layout. This example assumes that a trace identifies the hero image as the LCP element.

```tsx
<Image
  src="/hero.webp"
  alt={t("hero.alt")}
  fill
  preload
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
  className="object-cover"
/>
```

Preloading the wrong image competes with other requests. Next.js 16 deprecates `priority` in favor of `preload`. Use `loading="eager"` when you only need to disable lazy loading.

<a name="62-nextfont-zero-cls-typography"></a>

### 6.2 Typography

Both apps use system fonts. If you add a font, preload only the subsets needed by the current locale.

### 6.3 Script loading strategies (`next/script`)

Neither app loads a third-party script. When you add one, choose the strategy by when the script must run.

| Strategy            | Runs                                                                   | Use for                                  |
| ------------------- | ---------------------------------------------------------------------- | ---------------------------------------- |
| `beforeInteractive` | Before any Next.js code, without blocking hydration. Root layout only. | A consent banner or a critical polyfill. |
| `afterInteractive`  | After hydration starts. This is the default.                           | Analytics and tag managers.              |
| `lazyOnload`        | During browser idle time.                                              | A chat widget or a feedback form.        |

The `worker` strategy is experimental and does not work with the App Router. A new origin also needs an entry in the Content Security Policy in `lib/csp.ts`, which limits `script-src` to `'self'` and inline scripts.

## 7. Request-time waterfalls

A page that awaits one network call after another pays the sum of the round trips. Start independent reads together and await them once. Wrap request-time reads in `<Suspense>` so the static shell and the fallbacks stream first. See [data fetching](05-data-fetching.md).

## 8. Performance review checklist

- [ ] Compare the affected route before and after the change with `next analyze`.
- [ ] Inspect the client import chain, and defer optional work with `next/dynamic` or an `import()` in the handler.
- [ ] Import UI components and icons by path or by name. Keep barrel files out of feature code.
- [ ] Check reserved image and fallback dimensions, and check whether preloading improves LCP.
- [ ] Verify first paint in both locales and test at least one slow network condition.
- [ ] Check that dates and numbers render the same on the server and in the browser, with `TZ` and `LANG` set differently from the server.
- [ ] Test navigation away and back for UI that should persist or reset.
- [ ] Start independent reads together, and put each request-time read under `<Suspense>`.
