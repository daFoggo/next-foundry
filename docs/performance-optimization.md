---
title: Performance
description: Code splitting, lazy loading and Core Web Vitals.
---

# Frontend performance

This guide covers the browser cost of the dashboard and the public site: bundle size, state that survives navigation, the flash before hydration, and Core Web Vitals. See [data fetching](data-fetching.md) for network and rendering costs and [advanced patterns](advanced-patterns.md#1-instant-navigation-and-regression-testing) for instant-navigation tests.

The apps run Next.js 16 with `cacheComponents` and `partialPrefetching` enabled in `next.config.ts`. Server Components are split by route automatically. The work in this guide concerns Client Components and large libraries.

<a name="1-code-splitting--lazy-loading-lazy-loadingmd"></a>

## 1. Code splitting and lazy loading

### 1.1 Dynamic Client Components (`next/dynamic`)

`next/dynamic` wraps `React.lazy()` and `<Suspense>`. It moves a heavy Client Component into its own chunk, which the browser downloads when the component first renders. No dashboard component needs it today. Reach for it when an optional panel, such as an invoice PDF preview, would otherwise ship to every visitor of the route.

```tsx
"use client"

import dynamic from "next/dynamic"

import { Skeleton } from "@workspace/ui/components/skeleton"

// Loaded in its own chunk. The fallback has the size of the preview, so the layout does not shift.
const InvoicePreview = dynamic(() => import("./invoice-preview"), {
  loading: () => <Skeleton className="h-96 w-full" />,
})

// A module that reads `window` or `document` when it is imported cannot run on the server.
const InvoiceChart = dynamic(() => import("./invoice-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full" />,
})
```

> `ssr: false` works only in a Client Component. A Server Component that sets it fails the build.

A component that first renders after an interaction is not part of the server render. It does not need `ssr: false`. See `app/guides/lazy-loading.md` in the installed Next.js docs.

### 1.2 Interaction-based dynamic imports

Import a large library inside the event handler that needs it. The browser downloads the code on the first click, not on page load.

```tsx
"use client"

export function ExportButton({ invoices }: { invoices: Invoice[] }) {
  const t = useTranslations("invoices")

  async function exportToSheet() {
    // The library loads when the user clicks.
    const { utils, writeFile } = await import("xlsx")
    const sheet = utils.json_to_sheet(invoices)
    const book = utils.book_new()
    utils.book_append_sheet(book, sheet, "Invoices")
    writeFile(book, "invoices.xlsx")
  }

  return <button onClick={exportToSheet}>{t("export")}</button>
}
```

`packages/ui/src/lib/highlighter.tsx` uses the same idea for syntax highlighting. It maps each language to a dynamic `import()` and loads a grammar the first time code in that language renders.

```tsx
// packages/ui/src/lib/highlighter.tsx
const languages = {
  bash: () => import("shiki/langs/shellscript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  // ...
}

if (lang !== "ansi" && !shiki.getLoadedLanguages().includes(lang)) {
  await shiki.loadLanguage(languages[lang])
}
```

Measure before you split. If the library is small or the action is common, the extra request delays the first use for no gain.

### 1.3 Offloading heavy compute to Server Components

Do not ship a transformation to the client when the client only needs its result. A Server Component can format, highlight, or parse, and send plain HTML or a small record. For a read-only invoice, send the formatted text. Keep libraries that need secrets or server APIs in `server-only` modules.

`InvoiceTable` is a Server Component by default. It formats each amount with `formatMoney` and each date with `formatDate`, so `Intl` runs on the server and the client receives strings. See [internationalization](internationalization.md#6-numbers-and-dates).

<a name="2-package-bundling--tree-shaking-optimization"></a>

## 2. Package bundling and tree shaking

<a name="21-optimizepackageimports-zero-barrel-overhead"></a>

### 2.1 `optimizePackageImports`

A package that re-exports thousands of modules from one entry point slows development and inflates the bundle. Next.js rewrites imports from the packages on its default list into direct module paths. The list includes `lucide-react`, `date-fns`, `lodash-es`, and `recharts`.

The dashboard needs no `optimizePackageImports` entry. Import UI from `@workspace/ui/components/*`, one component per path, so no barrel file sits between the app and the component. Import icons by name from `lucide-react`, the one icon library that lint allows. For another large package, check the installed list in `app/api-reference/config/next-config-js/optimizePackageImports.md` and then add it.

```ts
// apps/dashboard/next.config.ts
const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["some-large-icon-pack"], // only for packages not on the default list
  },
}
```

### 2.2 Server external packages

Next.js bundles server dependencies. A dependency that needs native Node.js resolution, such as a package with a native binary, goes in `serverExternalPackages`. Confirm that the standalone output keeps the package and its native files, because both apps build with `output: "standalone"`.

```ts
const nextConfig: NextConfig = {
  serverExternalPackages: ["sharp"],
}
```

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

With Cache Components, Next.js hides a route that you leave with React's `<Activity>` and shows it again on return. It keeps up to 3 routes. React state and DOM state survive: form drafts, scroll position, open `<details>` elements, and media progress. A hidden route stays in the document with `display: none`.

This changes three habits:

- Unique IDs. Two hidden pages can share a hard-coded `id`. Use `useId` for IDs that labels and `aria-describedby` point at.
- Selectors. An end-to-end selector that matches a hidden element finds it. Filter on visibility.
- Resets. Leaving the new-invoice form does not clear a half-filled draft. That is often right, and sometimes it is not.

### 3.2 Resetting transient state on navigation

A draft should survive. A menu that was open should not. For a Client Component that must close when React hides it, reset the state in a `useLayoutEffect` cleanup.

```tsx
"use client"

import { useLayoutEffect, useState } from "react"

export function RowActions() {
  const t = useTranslations("invoices")
  const [open, setOpen] = useState(false)

  // The cleanup runs before Activity hides the component.
  useLayoutEffect(() => {
    return () => setOpen(false)
  }, [])

  return (
    <div>
      <button onClick={() => setOpen((value) => !value)}>{t("actions")}</button>
      {open && <RowActionMenu />}
    </div>
  )
}
```

A native popover keeps its state in the DOM. Call `hidePopover()` in the same cleanup. A dialog that opens from a URL should derive its state from a search parameter, so a reload and Back restore it. See [client state](client-state.md#53-state-outlives-navigation).

### 3.3 Deliberate subtree reset via `bfcacheId`

`useRouter().bfcacheId` changes when a push or replace navigation creates the segment again, and stays the same on Back, Forward, `router.refresh()`, and search-parameter changes. Use it as a `key` to reset a subtree on a fresh visit while Back still restores it.

```tsx
"use client"

import { Fragment } from "react"

import { useRouter } from "@/i18n/navigation"

export function ResetOnPush({ children }: { children: React.ReactNode }) {
  const { bfcacheId } = useRouter()
  return <Fragment key={bfcacheId}>{children}</Fragment>
}
```

Prefer a reset in an event handler, such as `onSubmit`, or a key derived from your data, such as a draft ID. Use `bfcacheId` last, mainly when you migrate old code.

## 4. Preventing flash before hydration

### 4.1 The problem

The server has no access to the visitor's time zone, theme, or stored preferences. A Client Component that formats a date with `toLocaleDateString()` renders one string on the server and another in the browser. React reports a hydration mismatch, or the text flickers when an effect fixes it.

The dashboard and the site avoid the mismatch at the source. `i18n/request.ts` fixes one time zone for every render, and formatting takes the locale from the request, never from the browser.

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

If a value must show the visitor's own time zone or theme before first paint, correct it with a script that runs while the browser parses the HTML. Render the server value, mark the element with `suppressHydrationWarning`, and add a script after it. React then keeps what the DOM holds.

```tsx
export function LocalDate({ id, iso }: { id: string; iso: string }) {
  return (
    <>
      <time id={id} dateTime={iso} suppressHydrationWarning>
        {new Date(iso).toUTCString()}
      </time>
      <script
        dangerouslySetInnerHTML={{
          __html: `document.getElementById(${JSON.stringify(id)}).textContent=new Date(${JSON.stringify(iso)}).toLocaleString()`,
        }}
      />
    </>
  )
}
```

Three limits apply:

- The script runs on a full page load only. Scripts that a client-side navigation inserts do not execute. For `<Link>` navigations, wrap the script in a Client Component as `app/guides/preventing-flash-before-hydration.md` shows.
- Interpolate only trusted values into the script, and escape them with `JSON.stringify`. `lib/csp.ts` allows inline scripts through `'unsafe-inline'` because nonces would force every page to render dynamically. A stricter policy would block the pattern.
- Keep `suppressHydrationWarning` on the one element the script changes. Both root layouts set it on `<html>`. That covers attributes that browser extensions or a theme script change before React loads, and it does not hide mismatches in the body.

<a name="5-declarative-view-transitions-view-transitionsmd"></a>

## 5. Declarative view transitions

<a name="51-shared-element-morphing-thumbnail-to-hero"></a>

### 5.1 Shared element between list and detail

React's `<ViewTransition>` animates between two renders. Next.js navigations through `<Link>`, `router.push()`, and `router.replace()` are transitions, so the animation starts with no configuration. Browser Back and Forward do not animate. Give the element on both pages the same `name`. A name that includes the record ID keeps each pair unique.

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

The apps render no `next/image` yet. When you add one, follow these rules:

- Give the image `width` and `height`, or put `fill` in a container with a fixed aspect ratio. A missing size causes layout shift.
- Set `sizes` on every responsive image and on every `fill` image. Without it, a phone downloads the desktop size.
- Mark the Largest Contentful Paint image with `preload`. In Next.js 16, `priority` is deprecated in favor of `preload`. Use `loading="eager"` when you only need to disable lazy loading. Add `fetchPriority="high"` when the image must outrank other requests.
- Use `placeholder="blur"` for a local image, or a small `blurDataURL`, so the space does not look empty while it loads.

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

Measure LCP before you preload. Preloading an image that is not the LCP element competes with the one that is.

<a name="62-nextfont-zero-cls-typography"></a>

### 6.2 `next/font` typography

`next/font` downloads the font at build time and serves it from the app's own origin, so the page makes no request to Google at runtime and the text does not shift when the font arrives. Each app's `app/[locale]/layout.tsx` loads Geist and Geist Mono, exposes them as CSS variables, and puts the variables on `<html>`.

```tsx
// apps/dashboard/app/[locale]/layout.tsx
import { Geist, Geist_Mono } from "next/font/google"

const fontSans = Geist({ subsets: ["latin", "vietnamese"], variable: "--font-sans" })
const fontMono = Geist_Mono({ subsets: ["latin", "vietnamese"], variable: "--font-mono" })

// ...
<html
  lang={locale}
  suppressHydrationWarning
  className={cn(fontSans.variable, fontMono.variable, "font-sans")}
>
```

Load only the families the app uses. `subsets` only chooses which files get a preload tag: `next/font` self-hosts every subset in the font CSS, so a missing subset does not make text fall back to a system font. Both layouts preload `"vietnamese"` because the site serves `/vi`; drop it if you remove that locale. Each subset adds a file to the preload list of every page. See [add a locale](add-a-locale.md).

### 6.3 Script loading strategies (`next/script`)

Neither app loads a third-party script. When you add one, choose the strategy by when the script must run.

| Strategy            | Runs                                                                   | Use for                                  |
| ------------------- | ---------------------------------------------------------------------- | ---------------------------------------- |
| `beforeInteractive` | Before any Next.js code, without blocking hydration. Root layout only. | A consent banner or a critical polyfill. |
| `afterInteractive`  | After hydration starts. This is the default.                           | Analytics and tag managers.              |
| `lazyOnload`        | During browser idle time.                                              | A chat widget or a feedback form.        |

The `worker` strategy is experimental and does not work with the App Router. A new origin also needs an entry in the Content Security Policy in `lib/csp.ts`, which limits `script-src` to `'self'` and inline scripts.

## 7. Request-time waterfalls

A page that awaits one network call after another pays the sum of the round trips. Start independent reads together and await them once. `DashboardNav` reads the session and two translation catalogs in parallel:

```tsx
// apps/dashboard/app/[locale]/(dashboard)/_components/dashboard-nav.tsx
const [session, t, tc] = await Promise.all([
  verifySession(),
  getTranslations("layout"),
  getTranslations("common.actions"),
])
```

Roles come from the session token, so the nav needs no backend call. Wrap request-time reads in `<Suspense>` so the static shell and the fallbacks stream first. See [data fetching](data-fetching.md).

## 8. Performance review checklist

- [ ] Compare the affected route before and after the change with `next analyze`.
- [ ] Inspect the client import chain, and defer optional work with `next/dynamic` or an `import()` in the handler.
- [ ] Import UI components and icons by path or by name. Keep barrel files out of feature code.
- [ ] Check reserved image and fallback dimensions, and confirm that the LCP image uses `preload`.
- [ ] Verify first paint in both locales and test at least one slow network condition.
- [ ] Check that dates and numbers render the same on the server and in the browser, with `TZ` and `LANG` set differently from the server.
- [ ] Test navigation away and back for UI that should persist or reset.
- [ ] Start independent reads together, and put each request-time read under `<Suspense>`.
