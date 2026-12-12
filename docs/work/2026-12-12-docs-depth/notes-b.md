# Docs depth, batch B

Lane S (docs only). Sources: the old docs in `project-wattprint` (read only) and the code in this repo. Next.js claims were checked against `apps/dashboard/node_modules/next/dist/docs` (Next 16.5.1).

## adding-a-feature

- Restored: a code sample for each step (schemas, `parseCreateForm`, `server.ts`, `queries.ts`, `actions.ts`, the Route Handler, `InvoiceForm`, route config, `WriteGate`, the page, a test), the test guidance, and the checklist. All samples are trimmed copies of files in `apps/dashboard`.
- Added what the old doc lacked: `ActionFailure` codes, `requireApiPermission` and `onUnauthorized: "throw"`, the permission matrix, the `nav.<id>` key, the `NAMESPACES` registration.
- Dropped: scopes, breadcrumbs, `NavIconName`, the OpenAPI export script, `design-system.md`, the Hairline UI mentions. This repo has none of them.
- Unverified: none. I did not run the e2e suite.

## client-state

- Restored: the mental-model table, file locations, the store factory, provider and hook, request-derived `initState`, selector rules (including the Zustand 5 crash), the Next.js sections (module-level stores, Server Components, Activity and `bfcacheId`, hydration), `persist`, `devtools` and `immer` notes, tests, anti-patterns, and the checklist.
- Dropped: the Wappi/copilot store, the `adoptUser` detail, the experiment tables and the sources list. They described the old domain or an experiment worktree.
- Changed: Zustand is not a dependency of this repo. The doc says so and states that the store samples are a plan. The store, provider and `useShallow` code was type-checked in a scratch project with Zustand 5 and React 19, not in the repo. The `bfcacheId` sample imports `useRouter` from `@/i18n/navigation`, because lint bans `next/navigation`'s `useRouter` and next-intl's router exposes `bfcacheId`.
- Unverified: the `persist`, `devtools` and `immer` statements and the server-render behaviors of a store come from the old doc's experiments with Zustand 5.0.15. I did not re-run them here.

## performance-optimization

- Restored: `next/dynamic`, interaction-based imports, server-side compute, `optimizePackageImports`, `serverExternalPackages`, `next analyze` (with `--snapshot`), Activity and `bfcacheId`, the hydration flash and inline script pattern, view transitions, `next/image`, `next/font`, `next/script`, and the checklist.
- Added from this repo: the highlighter's lazy `import()` per language, UTC time zone and `formatDate`, the `Promise.all` in `DashboardNav`, the Geist setup, the CSP that allows `'unsafe-inline'`.
- Dropped: the copilot panel, the Shiki Server Component sample, `@tabler/icons-react` config (lint bans it), the Wappi references.
- Finding, not fixed: both layouts load Geist with `subsets: ["latin"]` while the site serves Vietnamese. Geist offers a `vietnamese` subset. The doc says to compare `/vi` pages and add it. I did not change code.
- Unverified: samples for `next/dynamic`, `xlsx`, `ViewTransition`, `Image`, and the inline script are patterns. No file in the repo uses them, and the doc says so where it applies. I did not render them.

## project-structure

- Restored: principles, the full directory tree, the file responsibility table, component scopes, composition rules, lint boundaries (taken from `oxlint.config.ts` and `lint/design-system.mjs`), read and write paths, package extraction criteria with the real consumers, and the decision matrix. Kept the legacy anchors that other pages link to.
- Dropped: the production-monorepo comparison table, the `ui-patterns` and `hooks/` sections, the SVG diagrams (replaced by two text flows), the cross-feature code sample (this repo has one business feature, so any sample would be invented).
- Updated `apps/dashboard/features/README.md` to list the lint rules and to link the new section.
- Unverified: the `lib/` row in the dependency table is a convention, not a lint rule. The doc says so. Rules that old docs claimed for `server.ts` (no `lib/dal`) are not lint-checked here, and the doc lists them as intended flow.

## internationalization

- Rewritten from a 38-line page to a full guide: routing and `routing.ts`, the root layout, `next/root-params` and the `requestLocale` fallback, the proxies (site and dashboard order of steps), Route Handlers outside `[locale]` with `handlerLocale`, `notFound` catch-all, catalogs and namespaces, typed messages, Client Component messages (dashboard sends all, site sends `common`), localized navigation and the lint ban, the locale switch, `dashboardHref`, SEO and hreflang, adding a language, number and date formatting with `formatMoney` and `formatDate`, the docs site, and a checklist. Section 6 is the anchor `#6-numbers-and-dates` that the performance doc links to.
- Finding, not fixed: the dashboard has no test that `vi` has the same keys as `en`. The site has one in `lib/__tests__/seo.test.ts`. The doc says so.
- Unverified: `/en/...` redirecting to the unprefixed path, and `localeDetection: false` ignoring the cookie, are next-intl behaviors I did not run. A missing client namespace logging a missing-message error is also from next-intl's documented behavior. I confirmed in `next-intl` source that `NextIntlClientProvider` inherits messages when the prop is omitted.
- Also seen: `apps/web/README.md` lists a `sections/` folder that does not exist. I did not touch it.

## Checks

`pnpm exec oxfmt --check docs`, `pnpm --filter docs test`, and `pnpm --filter docs typecheck` passed before each commit. One full `pnpm check` ran at the end. It passed: 12 of 12 turbo tasks, plus lint and format check.
