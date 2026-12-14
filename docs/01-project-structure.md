---
title: Project structure
description: Choose a workspace, place dashboard files, and check import rules.
---

# Project structure and monorepo architecture

Start with the app that owns the behavior. For example, a change to invoice validation belongs in the dashboard. A change to the public homepage belongs in `apps/web`.

## 1. Core architectural principles

Keep related business logic in `apps/dashboard/features/<name>/`. A feature owns its schemas, backend calls, and any components specific to that feature.

Pages and layouts combine features. Keep route parameters in the page and pass values to components as props. A Route Handler accepts external requests and checks permissions before it calls a feature's server functions.

## 2. Directory layout

The pnpm workspace separates runnable apps in `apps/*` from shared packages in `packages/*`. Keep each workspace directly under one of those folders.

| Location                     | Responsibility                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| `apps/dashboard`             | The dashboard runs on port 3001 and serves the invoice API.                                |
| `apps/web`                   | The public site runs on port 3000 and publishes localized metadata and a sitemap.          |
| `apps/keycloak-theme`        | The Keycloak login theme has a local preview on port 3002.                                 |
| `packages/ui`                | Shared components wrap Base UI.                                                            |
| `packages/auth`              | The authentication package implements session handling, providers, and permission helpers. |
| `packages/brand`             | The brand package defines the project name.                                                |
| `packages/typescript-config` | Workspaces extend the [TypeScript presets](../packages/typescript-config/README.md).       |

For a dashboard change, use the [decision matrix](#7-decision-matrix) to narrow the location to a folder. The root `lint/` folder contains custom rules. The `deploy/` folder holds the Keycloak realm and theme image configuration.

### 2.1 Next.js app roots

The dashboard and public site keep `app/`, `lib/`, and `i18n/` at the app root. In each app, `@/` resolves to that root. The Keycloak theme keeps its source in `src/`.

## 3. Anatomy of a feature (`features/<name>/`)

The [invoice feature](../apps/dashboard/features/invoices/) contains `schemas.ts`, `server.ts`, and `__tests__/`. The [authentication feature](../apps/dashboard/features/auth/) uses `schemas.ts` and `actions.ts`. Its provider handles the network calls.

### File responsibilities

Add a file when you have a caller for it.

| File          | First statement          | Responsibility                                                                                                 |
| ------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `schemas.ts`  | No directive             | Define Zod schemas, types, and parsers that client and server code can use.                                    |
| `server.ts`   | `import "server-only"`   | Accept an access token, call `apiFetch`, and validate the response.                                            |
| `queries.ts`  | `import "server-only"`   | Check permissions for a page read and call `server.ts`. Use React `cache` for repeated reads within a request. |
| `actions.ts`  | `"use server"`           | Check access, validate input, write data, and refresh affected views.                                          |
| `components/` | Depends on the component | Accept data and actions as props.                                                                              |
| `__tests__/`  | No directive             | Test validation, backend requests, and action results.                                                         |

For example, an invoice page would need a query to authorize the read. The existing invoice Route Handler already authorizes its own requests.

<a name="31-component-scopes--placement-strategy"></a>

### 3.1 Component scopes and placement

Choose the narrowest location that covers the component's callers.

| Scope                                                   | Location                                          |
| ------------------------------------------------------- | ------------------------------------------------- |
| One route                                               | A private `_components/` folder beside `page.tsx` |
| One feature                                             | `features/<name>/components/`                     |
| Several dashboard features                              | `apps/dashboard/components/`                      |
| Shared interface elements independent of business rules | `packages/ui/src/components/`                     |

Next.js excludes folders that start with `_` from routing. When a view needs two features, import both in the page and compose them there.

<a name="32-component-composition--scaling-rules-vercel-guidelines"></a>

### 3.2 Component composition

Use `children` when the parent arranges content. Use a render prop when the parent supplies data to the caller's rendering function. If several Boolean props allow invalid combinations, define explicit variants.

React 19 components can accept `ref` as a prop. Place [client state](10-client-state.md) providers near their consumers. A Client Component can read a promise from a Server Component with `use(promise)` under `<Suspense>`.

<a name="4-dependency-direction--lint-boundary-enforcement"></a>

## 4. Dependency direction and lint boundaries

Check the importing file before you choose a module.

| Dashboard caller            | Use                                                               | Keep out                                                                         |
| --------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Page or layout              | Feature queries, components, configuration, and shared helpers    | Direct reads through a feature's `server.ts`                                     |
| API Route Handler           | Permission checks, schemas, and feature server functions          | Page redirects for JSON failures                                                 |
| Feature                     | Relative imports within the feature and shared helpers under `@/` | `@/app`, `@/features`, and `@/lib/env`                                           |
| Feature or shared component | Props, translations, and `@workspace/ui/components/*`             | Server functions, queries, and `lib/` modules for sessions, requests, or secrets |
| Shared `lib/` module        | Configuration, other shared helpers, and workspace packages       | Features and routes                                                              |

[Oxlint](../oxlint.config.ts) checks restricted imports, feature directives, and dashboard `index.ts` files. The direction of imports in `lib/` is a team convention. Import the exact module instead of re-exporting files through `index.ts`.

```ts
import { CreateInvoiceSchema } from "@/features/invoices/schemas"
```

Follow the [app rules](../lint/design-system.mjs) for these changes.

- Use [localized navigation and messages](06-internationalization.md) for links, visible text, and accessible labels.
- Use theme tokens and `lucide-react` icons. Keep direct Base UI imports in `packages/ui`.
- Read data on the server. The apps restrict imports of SWR and TanStack Query.
- Call `cacheLife` inside each dashboard `"use cache"` function.

Run the linter from the workspace root. Warnings fail the command.

```sh
pnpm lint
```

<a name="5-data-flow--state-management"></a>

## 5. Data flow and state management

Trace the [invoice Route Handler](../apps/dashboard/app/api/invoices/route.ts) to see where to make a change.

1. `GET` calls `requireApiPermission("invoices:read")`. `POST` requires `invoices:write`. Both return the permission failure response immediately.
2. `GET` parses the status filter. `POST` validates the request body with `CreateInvoiceSchema` and returns status 400 for invalid input.
3. The handler passes the session token to `fetchInvoices` or `postInvoice`. Each function calls `apiFetch` and validates the backend response.
4. The handler returns JSON. It passes backend failures to `respondError`.

For a proposed invoice page, read through a feature query under a local `<Suspense>` boundary. Use a Server Action for form submissions. See [data fetching](05-data-fetching.md).

### Client state rules

Keep filters and pagination in the URL so readers can share a view. Keep menu state and form drafts in the component. Consider a [client store](10-client-state.md) only when distant components share client-only state.

## 6. When to create a shared package

Keep invoice logic in the dashboard while it owns the feature. Extract a package when multiple apps need the same code or when a runtime or release requires a separate package. Shared configuration also belongs in `packages/`.

Declare dependencies in the workspace that imports them. Keep repository tooling at the root. Use package `exports` for shared source and relative imports inside the package. Turbopack compiles workspace source without `transpilePackages` or TypeScript path aliases.

Run a task for one workspace from the root. For example, check dashboard types with this command.

```sh
pnpm turbo run typecheck --filter=dashboard
```

<a name="7-decision-matrix-where-does-my-code-live"></a>

## 7. Decision matrix

Use these paths relative to `apps/dashboard/`.

| Change                                              | Location                                         |
| --------------------------------------------------- | ------------------------------------------------ |
| Localized page or layout                            | `app/[locale]/`                                  |
| JSON endpoint                                       | `app/api/<name>/route.ts`                        |
| Authentication callback or session expiry           | `app/auth/`                                      |
| Business rules and tests                            | [features](../apps/dashboard/features/README.md) |
| Shared requests, errors, and environment validation | [lib](../apps/dashboard/lib/README.md)           |
| Protected paths, roles, and provider registration   | [config](../apps/dashboard/config/README.md)     |
| Locale routing and translated text                  | `i18n/` and `messages/<locale>/`                 |
| Browser tests and local backend                     | `e2e/` and `scripts/mock-api.mjs`                |

For a change that spans several folders, follow [adding a feature](03-adding-a-feature.md).
