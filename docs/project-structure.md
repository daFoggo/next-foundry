---
title: Project structure
description: Folder layout, feature slices, lint boundaries and when to extract a package.
---

# Project structure and monorepo architecture

This guide explains how code is organized across the workspace, how a dashboard feature is laid out, which import rules lint enforces, and when to move code into `packages/`.

## 1. Core architectural principles

1. **Vertical slices.** Organize dashboard code by business domain, in `features/<name>/`, not by technical type. A feature owns its validation, reads, writes, and UI. The workspace has no top-level `controllers/`, `services/`, or `views/`.
2. **`app/` routes and composes.** A page or layout holds no business logic and makes no backend call. It authorizes through a query, calls feature queries, assembles feature components, and passes data down as props.
3. **Features do not know URLs.** A feature component takes data and actions as props. Because it reads no route parameters, it renders unchanged in a page, a dialog, or an embedded pane.
4. **Server first, with explicit boundaries.** Server Components read page data. Server Actions apply writes. Route Handlers serve HTTP callers. A file that touches the backend or a secret starts with `import "server-only"`.
5. **Lint enforces the rules.** Oxlint (`oxlint.config.ts`) rejects the boundary violations below, and warnings fail `pnpm lint`. A deliberate exception takes `// oxlint-disable-next-line <rule> -- <reason>` with the reason.

## 2. Directory layout

```text
next-foundry/
	apps/
		dashboard/                 authenticated app, port 3000
			app/                     routes and composition only
				[locale]/              root layout, error, forbidden, not-found, [...rest]
					(auth)/sign-in/      sign-in page
					(dashboard)/         signed-in shell, home, invoices/
				api/invoices/          Route Handlers answering in JSON
				auth/                  OAuth callback and session expiry (not localized)
				global-error.tsx       fatal error boundary, outside the root layout
			features/                auth, invoices
			components/layout/       app shell pieces such as the locale switch
			lib/                     dal, http, errors, action-result, auth, env, csp, url, respond
			config/                  routes, navigation, permissions, auth, site
			i18n/, messages/         next-intl routing, request config, catalogs
			e2e/                     Playwright specs
			scripts/mock-api.mjs     mock backend for e2e and local work
			proxy.ts                 session refresh, optimistic redirects, locale routing
		web/                       public site, port 3001
		docs/                      this documentation site (Fumadocs), port 3002
		keycloak-theme/            Keycloakify login theme
	packages/
		ui/                        shadcn components on Base UI (@workspace/ui)
		auth/                      session engine, providers, permissions helper (@workspace/auth)
		brand/                     brand name, logo components, color tokens (@workspace/brand)
		typescript-config/         shared tsconfig bases
	lint/                      Oxlint rules for the design system and the apps
	docs/                      the Markdown source of this site
	deploy/                    Keycloak realm and theme image
	scripts/                   sync-skills.mjs
```

| Location                     | Owner                                                                             |
| ---------------------------- | --------------------------------------------------------------------------------- |
| `apps/dashboard`             | Authenticated app, the invoice feature, and API Route Handlers.                   |
| `apps/web`                   | Public site with English and Vietnamese pages, metadata, and a sitemap.           |
| `apps/docs`                  | The documentation site. It publishes `docs/*.md` and its own MDX pages.           |
| `packages/ui`                | Shared components. Direct Base UI imports stay inside this package.               |
| `packages/auth`              | Auth contracts, cookies, proxy refresh, permission helpers, and provider modules. |
| `packages/brand`             | The one place that names the product.                                             |
| `packages/typescript-config` | Shared tsconfig bases. There is no root `tsconfig.json`.                          |
| `lint/`                      | Rules that machine-check the docs. Oxlint loads them from `oxlint.config.ts`.     |

Each Next.js app keeps its App Router files in `app/`. The dashboard keeps `config/`, `features/`, `lib/`, and `messages/` beside it.

### 2.1 No `src/` in the apps

The apps put `app/`, `components/`, and `lib/` at the app root. The `@/*` alias in `tsconfig.json` maps to `./*`, which is the layout the shadcn CLI expects. It also avoids a level such as `apps/dashboard/src/app/`. `packages/ui` does use `src/`, because its `exports` map points into it.

## 3. Anatomy of a feature (`features/<name>/`)

A feature folder is one slice of the product.

```text
features/invoices/
	schemas.ts
	server.ts
	queries.ts
	actions.ts
	components/
		invoice-table.tsx
		invoice-filter.tsx
		invoice-form.tsx
		invoice-status-badge.tsx
	__tests__/
```

Create only the files a feature needs. `features/auth` has `schemas.ts`, `actions.ts`, and `components/sign-in-form.tsx`. It has no `server.ts` or `queries.ts`, because the auth provider does the I/O. Do not scaffold empty files.

### File responsibilities

| File          | Starts with            | May import                                         | Must not import                                                         | Responsibility                                                                                                   |
| ------------- | ---------------------- | -------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `schemas.ts`  | Nothing                | `zod`                                              | Any server-only module                                                  | Zod schemas, inferred types, and small parsers. Safe on both sides of the client boundary.                       |
| `server.ts`   | `import "server-only"` | `@/lib/http`, `./schemas`                          | `@/lib/dal`, `app/`, other features                                     | Backend I/O. It receives the token, parses each response, and throws on failure. It knows nothing of sessions.   |
| `queries.ts`  | `import "server-only"` | `@/lib/dal`, `./server`, `./schemas`               | `app/`, other features                                                  | Reads for Server Components. It calls `requirePermission`, then `server.ts`, and wraps the read in `cache`.      |
| `actions.ts`  | `"use server"`         | `@/lib/dal`, `./server`, `./schemas`, `next/cache` | `app/`, other features                                                  | Mutations. They authorize, validate, write through `server.ts`, call `refresh()`, and redirect or return a code. |
| `components/` | Per file               | `@workspace/ui/*`, `./schemas`, props              | `server.ts`, `queries.ts`, `lib/dal`, `lib/http`, `lib/auth`, `lib/env` | UI. It receives data and actions through props.                                                                  |
| `__tests__/`  | Nothing                | Anything the test mocks                            | Nothing                                                                 | Tests for schemas, the backend mapping, and action behavior.                                                     |

Lint checks the directives and the import bans of section 4. A `server.ts` or `queries.ts` without `import "server-only"` fails, and an `actions.ts` without `"use server"` fails. The other columns describe the intended flow.

`server.ts` is the one place that names backend paths:

```ts
// features/invoices/server.ts
import "server-only"

import { apiFetch } from "@/lib/http"

export async function fetchInvoices(token: string /* , options */) {
  return InvoicesSchema.parse(await apiFetch(`/invoices${query}`, { token }))
}
```

<a name="31-component-scopes--placement-strategy"></a>

### 3.1 Component scopes and placement

Choose the folder by how many places use the component and who owns it.

| Scope                            | Location                             | Example                                                  |
| -------------------------------- | ------------------------------------ | -------------------------------------------------------- |
| One route                        | Route-local `_components/` directory | `app/[locale]/(dashboard)/_components/dashboard-nav.tsx` |
| Invoice feature                  | `features/invoices/components/`      | `invoice-table.tsx`                                      |
| App shell or shared dashboard UI | `apps/dashboard/components/`         | `components/layout/locale-switch.tsx`                    |
| Business-independent shared UI   | `packages/ui/src/components/`        | `@workspace/ui/components/button`                        |

Next.js ignores a folder that starts with `_`, so `_components/` never becomes a route.

When two features appear in one view, compose them in `app/`. A page can import `InvoiceFilter` and `InvoiceTable` from one feature and place them side by side, as `invoices/page.tsx` does. A page that needs a component from a second feature imports it too, and passes it to the first feature's component through `children` or a render prop. A feature never imports another feature.

Move a component to `apps/dashboard/components/` when its props and behavior no longer depend on a feature. It must accept only plain props. Lint rejects an import of `@/lib/dal`, `@/lib/http`, `@/lib/auth`, or `@/lib/env` from that folder.

<a name="32-component-composition--scaling-rules-vercel-guidelines"></a>

### 3.2 Component composition

- **No boolean prop pile.** Several booleans such as `isCompact`, `isAdmin`, and `showUser` multiply the states of one component. Split it into explicit variants or compound components.
- **Children over render props.** Use `children` when the parent controls layout, as `Card` and its parts do. Use a render prop when the parent supplies item data back to the child.
- **React 19 forms.** A component accepts `ref` as a prop, so `forwardRef` is not needed. Read a context with `use(Context)` and render it as `<Context value={...}>`. A Client Component can read a promise that a Server Component created with `use(promise)`.
- **Providers deep.** Mount shared client state next to the components that need it, not in the root layout. See [client state](client-state.md).

<a name="4-dependency-direction--lint-boundary-enforcement"></a>

## 4. Dependency direction and lint boundaries

Dependencies point down the table. A layer imports from the rows below it and never from a row above it.

| Layer                                  | May import                                                          | Never imports                                                                                          |
| -------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `app/` pages and layouts               | Features, `components/`, `lib/`, `config/`, `i18n/`, `@workspace/*` | `features/*/server.ts`. A page reads through `queries.ts`.                                             |
| `features/<name>/` (not `components/`) | Its own files, `lib/`, `config/`, `i18n/`, `@workspace/*`           | `app/`, other features, `@/lib/env`.                                                                   |
| `features/<name>/components/`          | Its own files, `components/`, `@workspace/ui/*`, `i18n/`            | Everything a feature never imports, plus `server.ts`, `queries.ts`, `lib/dal`, `lib/http`, `lib/auth`. |
| `components/`                          | `@workspace/ui/*`, `i18n/`                                          | `lib/dal`, `lib/http`, `lib/auth`, `lib/env`.                                                          |
| `lib/`                                 | Other `lib/` files, `config/`, `@workspace/*`                       | Features and `app/`.                                                                                   |

Lint enforces the `app/`, `features/`, and `components/` rows. The `lib/` row is a convention. The rules live in `oxlint.config.ts`. The files `lint/design-system.mjs` and `lint/rs.mjs` hold the shared rules.

```ts
// oxlint.config.ts
const featureLayers = [
  {
    group: ["@/app", "@/app/**"],
    message: "features/ must not import from app/.",
  },
  {
    group: ["@/features", "@/features/**"],
    message:
      "Features must not import other features. Compose them in app/, and use relative imports inside a feature.",
  },
  {
    group: ["@/lib/env", "@/lib/env/**"],
    message: "Features never read secrets: get them from @/lib/dal.",
  },
]
```

Other rules apply to every app:

- **Locale-aware navigation.** `next/link` and the `redirect`, `usePathname`, and `useRouter` exports of `next/navigation` are banned. Import them from `@/i18n/navigation`. See [internationalization](internationalization.md).
- **No hardcoded UI text and no literal locales.** JSX text and accessible attributes need a message key. `new Intl.*("en-US")` is rejected.
- **No arbitrary Tailwind values** such as `mt-[54px]`, and no `dark:` color pairs. Style through the theme tokens.
- **One icon library.** Import icons from `lucide-react`.
- **No client data library.** `@tanstack/react-query` and `swr` are banned. Read on the server. See [data fetching](data-fetching.md).
- **Base UI stays in `packages/ui`.** Apps import `@workspace/ui/components/*`.
- **Every `"use cache"` calls `cacheLife`.**
- **No barrel files.** `apps/dashboard/**/index.ts` is rejected. Import the exact file:

```ts
// Correct
import { InvoiceTable } from "@/features/invoices/components/invoice-table"

// Rejected: there is no features/invoices/index.ts
import { InvoiceTable } from "@/features/invoices"
```

Barrel files slow compilation, defeat tree shaking, and can pull server exports into a client bundle.

Within a feature, use relative imports. Across app layers, use `@/`. Outside the app, import a workspace package through its `exports`, such as `@workspace/ui/components/button`. Do not add tsconfig `paths` for workspace packages.

<a name="5-data-flow--state-management"></a>

## 5. Data flow and state management

On a read, the page renders under `<Suspense>`. A query authorizes through the DAL and passes the token to the feature's server module. The server module calls the backend and parses the response.

```text
page.tsx  ->  queries.ts  ->  lib/dal.ts            requirePermission("invoices:read")
                         ->  server.ts  ->  lib/http.ts  ->  backend
                         <-  parsed Invoice[]
page.tsx  <-  rows, rendered by a feature component
```

On a write, a form calls a Server Action. The action authorizes first, then validates, then writes, then refreshes.

```text
InvoiceForm  ->  createInvoiceAction
                   lib/dal.ts      requirePermission("invoices:write")
                   schemas.ts      parseCreateForm(formData)
                   server.ts       postInvoice(token, input)
                   next/cache      refresh()
                   i18n/navigation redirect({ href: INVOICES_PATH, locale })
InvoiceForm  <-  { ok: false, error } on an expected failure
```

See [reading on the server](data-fetching.md#4-reading-on-the-server) and [mutations](data-fetching.md#8-mutations).

### Client state rules

- **URL first.** Filters, search, and pagination live in the URL. `InvoiceFilter` links to `?status=paid` and keeps no state.
- **Component state.** Menus, hover, and form drafts live in `useState` or `useActionState`.
- **A store last.** The dashboard has no client store today. Add one only for client-only state that distant components share. See [client state](client-state.md).

## 6. Monorepo package extraction: when to extract to `packages/`

Extracting too early is a common failure in monorepos. A package costs a `package.json`, an `exports` map, and a release boundary, and it makes a refactor across that boundary harder. Extract code into `packages/<name>` when at least one condition applies.

1. **Two real consumers.** Two apps need the same code. Today `packages/ui` is used by every app, `packages/brand` by the dashboard, the site, and the Keycloak theme, and `packages/auth` by the dashboard only. It exists so a second app, such as a back office, can reuse sessions without a copy.
2. **A different runtime or deployment target.** A worker or an extension needs an explicit boundary.
3. **An independent release.** The code is published to a registry or to third parties.
4. **Shared infrastructure with no business meaning.** UI primitives, brand tokens, and tsconfig bases qualify.

Keep invoice-specific code in the dashboard while that app owns the feature. A package is a source package: TypeScript behind `exports`, compiled by each app's Turbopack, with relative imports inside the package and no `transpilePackages`. Run work through Turborepo with `pnpm turbo run <task> --filter=<package>`. Put each dependency in the package that uses it. The root holds repo tooling only.

Do not extract for these reasons:

- To keep folders tidy. `features/<name>/` and lint already isolate code.
- To speed up builds. Turborepo caches per workspace, and many small packages add linking and lockfile cost.
- To share code with a client that has a different platform. Keep platform code in its own client.

<a name="7-decision-matrix-where-does-my-code-live"></a>

## 7. Decision matrix

| Need                                                                 | Location                                                   |
| -------------------------------------------------------------------- | ---------------------------------------------------------- |
| Route or layout                                                      | `apps/dashboard/app/[locale]/` or `apps/web/app/[locale]/` |
| UI used by one route only                                            | `app/[locale]/<group>/<route>/_components/`                |
| Invoice schema, query, action, or UI                                 | `apps/dashboard/features/invoices/`                        |
| Route Handler for HTTP callers                                       | `apps/dashboard/app/api/<name>/route.ts`                   |
| Server request or error handling shared by features                  | `apps/dashboard/lib/`                                      |
| Dashboard route, navigation, permission, auth, or site configuration | `apps/dashboard/config/`                                   |
| App shell or shared dashboard component                              | `apps/dashboard/components/`                               |
| Translation                                                          | App-local `messages/<locale>/<namespace>.json`             |
| Shared shadcn component                                              | `packages/ui/src/components/`                              |
| Product name, logo, or brand colors                                  | `packages/brand/`                                          |
| Auth provider implementation                                         | `packages/auth/src/providers/<id>/`                        |
| A rule the docs state and a machine can check                        | `lint/` and `oxlint.config.ts`                             |

The [feature README](../apps/dashboard/features/README.md) summarizes section 3 for readers who work inside `features/`.
