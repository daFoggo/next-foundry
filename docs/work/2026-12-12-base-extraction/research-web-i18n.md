# Research: next-intl on Next 16 with Cache Components (apps/web)

Verified on 2026-12-12 with `next@16.5.1`, `next-intl@4.17.2` (range `^4.14.10`, as in the dashboard), React 19.3.1. Sources: `node_modules/next/dist/docs/`, the dashboard worktree (`i18n/`, `proxy.ts`, `app/[locale]/layout.tsx`), and runs of this app.

## Conventions shared with the dashboard

- `defineRouting({ locales: ["en","vi"], defaultLocale: "en", localePrefix: "as-needed", localeDetection: false })`. English has no prefix, Vietnamese lives under `/vi`. This is what `docs/internationalization.md` specifies for both apps.
- `i18n/request.ts` resolves the locale from `next/root-params` (`locale()`), and falls back to `requestLocale` where root params do not exist (Route Handlers, Server Actions). Messages load per namespace from `messages/<locale>/<namespace>.json`; the `NAMESPACES` list is the single registry. `global.d.ts` types the keys from the English catalog.
- `[locale]` is the root layout (it renders `<html lang>`). Unprefixed and unmatched paths reach it because `proxy.ts` rewrites them; `[...rest]/page.tsx` calls `notFound()` so the 404 renders inside the layout.

## Findings

| Question                      | Answer                                                                                                                                                                                | Evidence                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| File name for the interceptor | `proxy.ts`, default export or named `proxy`. `middleware.ts` is the old name.                                                                                                         | `docs/app/api-reference/file-conventions/proxy.md`; `next build` prints `ƒ Proxy (Middleware)`         |
| `setRequestLocale` needed?    | No. Root params make pages static without it, so neither app calls it.                                                                                                                | `docs/app/api-reference/functions/next-root-params.md`; build output below                             |
| Static rendering              | `generateStaticParams` in `[locale]/layout.tsx` is required: with `cacheComponents` every root param needs at least one value or the build fails.                                     | same doc, "Root parameters and generateStaticParams"                                                   |
| Build result                  | `/en`, `/vi`, `/en/about`, `/vi/about` prerender as `○ Static`.                                                                                                                       | `pnpm --filter web build`                                                                              |
| Where `params` is read        | `await params` in layouts and `generateMetadata`; validate with `hasLocale` and `notFound()`.                                                                                         | typecheck: `params.locale` is `string`, so the guard also narrows it for `getTranslations({ locale })` |
| Proxy matcher                 | Exclude `_next/static`, `_next/image`, `__nextjs_font` and any path with a dot, so `sitemap.xml`, `robots.txt` and assets are not rewritten.                                          | `curl` below                                                                                           |
| `/en`                         | next-intl redirects to `/` (307) under `as-needed`.                                                                                                                                   | `curl -i /en`                                                                                          |
| Language switch               | next-intl `Link` with `locale` and `usePathname()`. The root layout changes, so Next does a full navigation.                                                                          | Playwright test                                                                                        |
| Metadata and hreflang         | `metadataBase` in the layout makes relative `alternates` absolute. Per page: `canonical`, `languages` (`en`, `vi`, `x-default` = English), Open Graph `locale` and `alternateLocale`. | rendered `<link rel="alternate" hreflang>` on `/vi/about`                                              |
| Sitemap                       | `app/sitemap.ts` returns one entry per nav page per locale, each with `alternates.languages`. Next renders `xhtml:link` entries.                                                      | `curl /sitemap.xml`                                                                                    |
| JSON-LD                       | Inline `<script type="application/ld+json">` with `<` escaped to `<`.                                                                                                                 | rendered HTML                                                                                          |

## Differences from the reference app

The reference prefixes English and leaves Vietnamese bare,. This app follows the docs: English bare, `/vi` prefixed. The task text mentions `/` redirecting to `/en`; that holds only for `localePrefix: "always"`, which contradicts `docs/internationalization.md`, so `/en` redirects to `/` instead.

## Run notes

- `pnpm --filter web build` passes; route table lists `○ /en`, `○ /vi`, `○ /en/about`, `○ /vi/about`, `○ /robots.txt`, `○ /sitemap.xml`.
- Dev logs two third-party warnings: next-themes' inline script ("Encountered a script tag while rendering React component") on the full navigation after a language switch, and an `instant` validation notice for the `[...rest]` 404. Neither affects output; the dashboard has the same pair.
