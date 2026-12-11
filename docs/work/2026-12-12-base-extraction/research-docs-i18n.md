# Research: i18n for apps/docs

Date 2026-12-12. Stack: Next 16.5.1 (Cache Components), `fumadocs-core` 16.20.4, `fumadocs-mdx` 16.1.2, `next-intl` 4.17.2.

## Question

Fumadocs i18n alone, or `next-intl` for UI strings? The site is headless: it uses `fumadocs-core` and `fumadocs-mdx`, not `fumadocs-ui`.

## What Fumadocs gives in headless mode

Source: installed `.d.ts` and `.js` of `fumadocs-core`, plus the running site.

| Need               | API                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Locale config      | `defineI18n({ languages, defaultLanguage, hideLocale, parser, fallbackLanguage })`                                       |
| Per-locale content | `parser: "dot"` reads `page.vi.mdx` and `meta.vi.json`. `"dir"` reads `vi/page.mdx`.                                     |
| Loader             | `loader({ i18n })`. `getPage(slug, lang)`, `getPages(lang)`, `getPageTree(lang)`.                                        |
| Fallback           | `fallbackLanguage` defaults to `defaultLanguage`: a page with no twin returns the English one.                           |
| URL prefix         | `hideLocale: "never"` puts `/vi` in `page.url`. `"always"` and `"default-locale"` hide it.                               |
| Search             | `createI18nSearchAPI("advanced", { i18n, indexes })`, each index carries `locale`. Client: `useFetchSearch({ locale })`. |
| Middleware         | `fumadocs-core/i18n/middleware`: rewrites and cookie logic for `hideLocale`.                                             |
| UI strings         | `defineTranslations()`: only for `fumadocs-ui` labels. Nothing for our own components.                                   |

`fumadocs-mdx` needs no config for the dot parser: `defineDocs` already globs `**/*.{md,mdx}` and `**/*.json`.

## What Fumadocs does not give

It has no message catalog, no plural rules and no `<Link>` that adds a locale. The shell, `ComponentPreview`, search and TOC still need translated text.

## Options

1. **Fumadocs only.** Own a small `messages.ts` and a locale-aware `Link`. We would rebuild what `next-intl` ships, and the repo lint rules (`@/i18n/navigation`, `useTranslations`) point at `next-intl`.
2. **`next-intl` for everything.** It has no content model: `.vi.mdx` fallback and a per-locale page tree would be ours.
3. **Both, split by job (chosen).** `next-intl` owns UI strings, `Link`, `usePathname`, `Intl` formatters and the locale proxy. Fumadocs owns content, page trees, fallback and search indexes.

## Decision: option 3

- It matches `docs/internationalization.md` and the app lint rules, so the docs override shrinks to one folder.
- `defineI18n({ hideLocale: "always" })` keeps `page.url` free of the prefix. `next-intl` `Link` adds the active one, so both libraries agree and no URL is built by hand.
- `localePrefix: "always"`: `/` redirects to `/en`. Every page is then static, with no rewrite. The dashboard uses `as-needed`; this site does not need clean English URLs.
- Locale reaches components through `next/root-params` (`app/[locale]/layout.tsx` is the root layout). `next-intl` reads it in `i18n/request.ts`. No `headers()` call, so Cache Components keep the shell static. `setRequestLocale` is deprecated for this.
- Messages are one `messages/<locale>.json` per locale. The site has about 40 strings, so the per-namespace folders of `docs/internationalization.md` would add files for nothing.

## Verified by running

- `next dev` and `next build` with `cacheComponents` and `partialPrefetching`: 74 static pages, no prerender errors.
- `/` redirects to `/en`. `/en`, `/vi`, `/vi/docs/components/button` (Vietnamese page), `/vi/docs/components/avatar` (English fallback) and `/vi/standards/*` return 200. Unknown slugs return 404.
- `<html lang>` follows the locale. `<link rel="alternate" hrefLang>` lists `en`, `vi` and `x-default`.
- `/api/search?locale=vi` returns Vietnamese titles first. English-only standards also match in `vi` through the fallback.
- A built-page crawler (`__tests__/links.test.ts`) failed on `/standards` before its static params were added, then passed.
- Dropping the Turbopack alias for `fumadocs-core/server`: the import comes from the `_markdown` export (`includeProcessedMarkdown`, default on). The site never reads it, so `postprocess: { includeProcessedMarkdown: false }` removes the import.

## Read in docs only, not run

- `hideLocale: "default-locale"` and the `fumadocs-core/i18n/middleware` rewrite. Not used.
- `fallbackLanguage: null`. Not used.
- Domain-based routing and `Accept-Language` detection. `localeDetection` is off, as in the other apps.

## Not viewed in a browser

All checks used `curl` and the build output. No screenshot of the language switcher, the dropdowns or the Vietnamese pages.
