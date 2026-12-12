# Docs depth, worker A

Docs rewritten in place: `data-fetching`, `routing-and-layouts`, `advanced-patterns`, `authentication`. A one-line cross-link edit went into `auth-providers`. Front matter and `docs/meta.json` are unchanged. Heading anchors that other pages link to are kept (`#44-request-time-data`, `#52-per-user-data`, `#74-route-handlers`, `#8-mutations`, `#52-asynchronous-params-and-searchparams`, `#1-instant-navigation-and-regression-testing`, and others).

Next.js claims were checked against the docs of the installed package (16.5.1), read from the main checkout at `D:/Dev_Projects/next-foundry/apps/dashboard/node_modules/next/dist/docs/app/`. This worktree has no Next install of its own beyond what `pnpm install` created.

## Method

- Samples marked "(pattern; not in the repo)" are sketches with placeholder names. They use real APIs (`requirePermission`, `requireApiPermission`, `refresh`, `cacheLife`, `connection`, `after`, `instant`), which I checked against the Next docs or the repo. They are not compiled.
- Samples with a file path comment and no marker are excerpts from the repo, trimmed. I copied them from the files.
- No old domain words remain. The old multi-zone, Wappi, case, device, and billing material was dropped or replaced with invoices.

## data-fetching (165 to 525 lines, 0 to 21 fences)

Restored:

- The `io()` rule with the `apiResponse` example from `lib/http.ts`.
- The layered call diagram and the lint boundaries.
- `server.ts` and `queries.ts` excerpts, and the `apiFetch` rules (timeout, 503, 401 handling, `onUnauthorized`).
- Parallel and preload reads, `cache` deduplication, and request-time data with the real invoices page.
- The error table, plus `error.tsx`, `forbidden.tsx`, and `authInterrupts`.
- `"use cache"` rules, the `cacheLife` profile table, lifetime thresholds, and cache storage.
- Per-user data: the `getSession` private cache and the extract-and-pass option.
- Streaming rules, `loading.tsx`, the `use()` pattern, the list table and `parseStatusFilter`, the client-library rules, Route Handlers (`/api/invoices` excerpt), the full `createInvoiceAction` and its rules, tag naming, `InvoiceForm` pending state, and the prefetch summary.

Dropped:

- The TanStack Query comparison measurement and the `vercel-react-best-practices` rule name. Neither can be checked against this repo.
- The `<Form>` from `next/form` filter. The repo filters with `Link`.
- The Wappi `/api/copilot` exception, the `getOverview` and `VN_TIMEZONE` text, and the instant-spec runbook pointer. None exists here.

Unverified:

- The `getCustomers`, `getCurrencies`, `getNotes`, and `InvoiceChart` names are placeholders, and the samples are labeled. The repo has no cached shared read and no Client Component that uses `use()`.
- The 50-second hang for a runtime promise in a cache scope and the 50 MB LRU default come from the old doc. I did not re-check them in the 16.5.1 docs.
- The tag limits (128 tags, 256 characters) also come from the old doc.

## routing-and-layouts (126 to about 540 lines, 0 to 22 fences)

Restored:

- The segment hierarchy, as a text tree, because the old figure does not exist in this repo.
- `layout` versus `template` behavior and a `template.tsx` sketch.
- Route groups, with the real `(auth)` and `(dashboard)` groups and the `[...rest]` catch-all.
- Parallel routes and the `default.tsx` rule (the build fails without it, confirmed in the Next docs).
- The deep-linked modal pattern, route parameter conventions, and async `params` with the real invoices page.
- `generateStaticParams` from the locale layout.
- The real `error.tsx` and `global-error.tsx`, a status table for `notFound`, `forbidden`, and `unauthorized`, and `navigationFor` with the real `WriteGate`.
- A new proxy section from `proxy.ts`.
- Metadata (`generateMetadata`, `pageMetadata`, the `sitemap.ts` and `robots.ts` excerpts) and an `opengraph-image` sketch.

Dropped:

- The `NAV_SCOPES`, breadcrumb, and `@crumbs` material. The repo has no scopes or breadcrumb. I replaced it with the permission-filtered nav and the `WriteGate` pattern, and one paragraph on how a breadcrumb should behave.
- The multi-zone section. `apps/web` has no rewrites to the dashboard in this repo.
- The dashboard `robots.ts`. The dashboard ships none.

Changed:

- The old Section 7 (metadata) is now Section 8, because I added a proxy section as 7. The old `#7-metadata-seo--opengraph` anchor is kept. No page links to it.

Unverified:

- The slot, modal, `template.tsx`, and `opengraph-image.tsx` samples are patterns. The dashboard has none of them. The modal sample uses placeholder `InvoiceDialog` and `InvoiceDetail`.
- I did not run `next build` to check that the proxy matcher skips every metadata file. I describe the matcher text only.

## advanced-patterns (91 to about 355 lines, 0 to 11 fences)

Restored:

- The instant-navigation model, rules, and runbook, rewritten for what exists: the `exposeTestingApiInProductionBuild` flag, the `EXPOSE_TESTING_API` pass-through in `turbo.json`, the Playwright config with its mock API, and the CI e2e job.
- An `instant()` spec sketch (checked against the Next guide).
- The presigned upload sample with the real `connect-src 'self'` CSP implication.
- The SSE handler, using `requireApiPermission` and `connection()`, and the `router.refresh()` client with debouncing.
- The `after()` sample, and the shipped `instrumentation.ts`, plus a note about `instrumentation-client.ts`.

Dropped:

- The old claim that `next dev` does not prefetch, and the claim that CI has no e2e job. The 16.5.1 guide says `instant()` works against `next dev`, and `ci.yml` now has an e2e matrix.
- The `X-Step-Up` and avatar upload details.

Unverified:

- `@next/playwright` is not installed, so the `instant()` sample is not run. I wrote the runbook to say so.
- The runbook relies on Playwright's `webServer.env` being merged over `process.env`, so the exported flag reaches `next build` and `next start`. I did not run it. If the flag does not reach them, set it in the `webServer.env` blocks.
- The advice that a pass-through env variable does not enter the Turborepo hash comes from the Turborepo docs shipped in `node_modules/turbo/docs`.

## authentication (55 to about 235 lines, 2 to 12 fences)

Restored and adapted:

- The flow diagram for the generic redirect flow, in place of the Keycloak-and-demo diagram.
- The principles, with the verification rules read from `claims.ts`.
- The file map, the `@workspace/auth` export table, `AUTH_OPTIONS`, and `Session`.
- Capabilities and the real sign-in page.
- Permissions (`definePermissions`, the three layers), the DAL helpers with code, and the proxy refresh rules (60 seconds, shared single-use refresh, outage versus `invalid_grant`).
- The sign-in and sign-out actions, cookies (names, chunking pointer, per-state PKCE), backend requests, and a test map.

Dropped:

- Account settings, step-up tokens, demo guests, Google linking, TOTP, `HOME_PERMISSIONS`, and `memberKind`. This repo has none of them.
- The FastAPI and Envoy section.
- The `<Can>` guard-component note.

How the two pages split:

- `authentication.md` owns the session model: flow, DAL, proxy, permissions, actions, cookies, and tests.
- `auth-providers.md` owns the registry, the environment variables, the Keycloak methods, and the provider rules. I changed two of its rule bullets to link to the matching sections here.
- Both pages mention the registration snippet and `getAuthProvider`. `authentication.md` shows only `AUTH_OPTIONS`.

Unverified:

- The flow is a text diagram, not a Diagram Design figure. The `diagram-design` skill was not run.
- I did not run the sign-in flow against a live Keycloak. The flow text comes from `server.ts`, `proxy.ts`, and the actions.

## Checks

For each commit I ran `pnpm exec oxfmt --check docs`, `pnpm --filter docs test` (25 tests passed), and `pnpm --filter docs typecheck`. The full `pnpm check` result is in the worker report.
