---
title: Performance
description: Code splitting, lazy loading and Core Web Vitals.
group: architecture
---

# Frontend performance

See [data fetching](data-fetching.md) for network and rendering costs and [advanced patterns](advanced-patterns.md#1-instant-navigation-and-regression-testing) for instant-navigation tests.

<a name="1-code-splitting--lazy-loading-lazy-loadingmd"></a>

## 1. Code splitting and lazy loading

### 1.1 Dynamic Client Components (`next/dynamic`)

If an optional invoice preview needs a large client bundle, render it on demand and load it through `next/dynamic`. Size the loading fallback to match the preview. Use `ssr: false` only inside a Client Component when the imported module needs browser APIs during render.

### 1.2 Interaction-based dynamic library imports

If an invoice export needs a large formatting library, import it in the click handler. Measure the initial bundle and the time until the export is ready. Use the direct browser or server path if the export is small.

### 1.3 Offloading heavy compute to Server Components

Format data on the server when the client needs only the result. For a read-only invoice, send formatted text or a minimal data record. Keep libraries that need secrets or server APIs in server-only modules.

<a name="2-package-bundling--tree-shaking-optimization"></a>

## 2. Package bundling and tree shaking

<a name="21-optimizepackageimports-zero-barrel-overhead"></a>

### 2.1 `optimizePackageImports`

Use direct imports from `@workspace/ui/components/*` and named icons from `lucide-react`. Check the installed Next.js optimization list before adding a library to `experimental.optimizePackageImports`. The default list includes `lucide-react`.

### 2.2 Server external packages

Use `serverExternalPackages` for a server dependency that needs native Node.js resolution. Confirm that the production runtime includes the dependency and any native files.

### 2.3 Turbopack Bundle Analyzer

Run the analyzer in the app that has the regression. Check the import chain on the affected route before changing it.

```sh
pnpm --filter dashboard exec next analyze
pnpm --filter dashboard exec next analyze --output
```

The second command writes diagnostics for comparison. Check client and server results separately.

<a name="3-preserving-ui-state-with-react-19-activity"></a>

## 3. Preserving UI state with React Activity

### 3.1 What is preserved automatically

With Cache Components, Next.js can hide recently visited routes with React's `<Activity>`. State such as drafts and scroll position can survive navigation. Use visible-element selectors in tests.

### 3.2 Resetting transient state on navigation

Close transient controls when the interaction ends. For UI that must close when React hides a route, use cleanup in `useLayoutEffect`. Prefer explicit state resets or keys tied to records. See [client state](client-state.md#53-state-outlives-navigation).

### 3.3 Deliberate subtree reset via `bfcacheId`

Use `useRouter().bfcacheId` as a subtree key when you need to reset on push or replace while preserving browser Back and Forward restoration. Prefer a smaller reset that changes only the state the user expects to lose.

## 4. Preventing flash before hydration

### 4.1 The problem

Rendering the same invoice date with different time zones on the server and client can change the initial markup. Set a consistent locale and time zone or move formatting to the server.

### 4.2 The synchronous inline script pattern

For a preference known only to the browser that must apply before paint, use the established theme provider or a small synchronous script. Keep its input trusted and compatible with the site's Content Security Policy. Scope `suppressHydrationWarning` to the element the script changes.

<a name="5-declarative-view-transitions-view-transitionsmd"></a>

## 5. Declarative view transitions

<a name="51-shared-element-morphing-thumbnail-to-hero"></a>

### 5.1 Shared element between list and detail

If testing a transition between an invoice row and its detail page, give matching `<ViewTransition>` elements the same stable name based on the invoice ID. Check the installed Next.js and React guidance before enabling the integration. Keep navigation usable without animation and honor reduced motion.

<a name="6-core-web-vitals--asset-optimization"></a>

## 6. Core Web Vitals and asset optimization

### 6.1 `next/image` best practices

Supply image dimensions or constrain a `fill` container. Set `sizes` to describe responsive widths. Measure Largest Contentful Paint before preloading an image. Use `preload` for a consistent hero candidate that needs early discovery. Use a small placeholder when it helps while the image loads.

<a name="62-nextfont-zero-cls-typography"></a>

### 6.2 `next/font` typography

Use `next/font` to serve fonts with the app. Load only the families, styles, and subsets needed by each app. Include the glyphs required by both locales.

### 6.3 Script loading strategies (`next/script`)

Use `beforeInteractive` for scripts that must run before interaction. Use `afterInteractive` for scripts that can wait for hydration to begin. Use `lazyOnload` for optional scripts that can wait for browser idle time.

## 7. Performance review checklist

- [ ] Compare the affected route before and after the change.
- [ ] Inspect the client import chain and defer optional work where it improves the initial load.
- [ ] Check reserved image and fallback dimensions.
- [ ] Verify first paint in both locales and test at least one slow network condition.
- [ ] Test navigation away and back for UI that should persist or reset.
