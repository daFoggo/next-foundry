---
title: Project structure
description: Folder layout, feature slices, lint boundaries and when to extract a package.
group: architecture
---

# Project structure and monorepo architecture

## 1. Core architectural principles

- Keep dashboard business logic in `features/<name>/`. A feature owns its validation, reads, writes, and UI.
- Compose routes, layouts, and features in `app/`. Keep backend access in server-only modules.
- Read page data in Server Components. Apply writes through Server Actions. Use Route Handlers for HTTP callers.

## 2. Directory layout

| Location                                             | Owner                                                                                                |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `apps/dashboard`                                     | Authenticated app, invoice feature, and API Route Handlers. Local origin is `http://localhost:3000`. |
| `apps/web`                                           | Public site. Local origin is `http://localhost:3001`.                                                |
| `packages/ui`                                        | Shared shadcn components. Keep direct Base UI imports inside this package.                           |
| `packages/auth`                                      | Auth contracts, cookies, proxy refresh, permissions helpers, and provider modules.                   |
| `packages/typescript-config`, `lint/` (Oxlint rules) | Shared tool configuration.                                                                           |

Each Next.js app keeps its App Router files in `app/`. The dashboard keeps `config/`, `features/`, `lib/`, and `messages/` beside it.

## 3. Anatomy of a feature (`features/<name>/`)

```text
features/invoices/
	schemas.ts
	server.ts
	queries.ts
	actions.ts
	components/
	__tests__/
```

### File responsibilities

| File          | Responsibility                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `schemas.ts`  | Zod schemas and inferred types for input and invoice data. Safe to import on both sides of the client boundary.           |
| `server.ts`   | Server-only backend I/O through `lib/http.ts`. Parse responses before they reach callers. Receive credentials explicitly. |
| `queries.ts`  | Server-only reads for Server Components. Authorize through the DAL and select the cache policy.                           |
| `actions.ts`  | Server Actions. Authorize, validate, write, and refresh the affected data.                                                |
| `components/` | Feature UI. Receive data and actions through props.                                                                       |
| `__tests__/`  | Tests for this feature's schemas, backend mapping, and action behavior.                                                   |

<a name="31-component-scopes--placement-strategy"></a>

### 3.1 Component scopes and placement

| Scope                            | Location                             |
| -------------------------------- | ------------------------------------ |
| One route                        | Route-local `_components/` directory |
| Invoice feature                  | `features/invoices/components/`      |
| App shell or shared dashboard UI | `apps/dashboard/components/`         |
| Business-independent shared UI   | `packages/ui/src/components/`        |

When two features appear in one view, compose them in `app/`. Move a component to app-level shared UI when its props and behavior no longer depend on a feature.

<a name="32-component-composition--scaling-rules-vercel-guidelines"></a>

### 3.2 Component composition

Use named components or explicit variants when combinations of boolean props obscure how the UI renders. Compose with `children` when the parent controls layout. Use a render prop when the parent supplies item data.

In React 19, a component can accept `ref` as a prop. A Client Component can read a context or a server-created promise with `use`. Mount shared client state near the components that need it.

<a name="4-dependency-direction--lint-boundary-enforcement"></a>

## 4. Dependency direction and lint boundaries

| Caller             | Dependencies                                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `app/`             | Composes features and app components. Reads app configuration.                                                        |
| `features/<name>/` | Uses files in its own feature, app infrastructure, and shared UI.                                                     |
| App and feature UI | Use props and shared UI. Feature components stay clear of `queries.ts`, `server.ts`, `lib/dal.ts`, and `lib/http.ts`. |
| `lib/`             | Holds infrastructure shared by features. Server-only files protect secrets and backend access.                        |

Keep these boundaries in the Oxlint config (`oxlint.config.ts`). Features do not import `app/` or other features. Use relative imports within a feature and `@/` for app-level imports. Import files directly. Use shadcn components from `@workspace/ui/components/*` and icons from `lucide-react`.

<a name="5-data-flow--state-management"></a>

## 5. Data flow and state management

On a read, the page calls a query. The query checks access in `lib/dal.ts` and passes the token to the feature's server module. The server module uses `lib/http.ts` and parses the response. See [reading on the server](data-fetching.md#4-reading-on-the-server).

On a write, the Server Action checks access, validates input, and calls the server module. The action refreshes the affected data and returns an outcome the UI can render. See [mutations](data-fetching.md#8-mutations).

### Client state rules

Put invoice filters and pagination in the URL. Keep invoice row selection in the closest Client Component that owns the table and its actions. See [client state](client-state.md).

## 6. Monorepo package extraction: when to extract to `packages/`

Extract a package when at least one condition applies.

- Two actual consumers need the same code.
- A distinct runtime or deployment requires an explicit boundary.
- The code has its own release or publishing cycle.
- The code is shared infrastructure, such as UI or tooling.

Keep invoice-specific code in the dashboard while that app owns the feature. Use package exports for supported public imports. Keep relative imports inside each package.

<a name="7-decision-matrix-where-does-my-code-live"></a>

## 7. Decision matrix

| Need                                                                 | Location                                                   |
| -------------------------------------------------------------------- | ---------------------------------------------------------- |
| Route or layout                                                      | `apps/dashboard/app/[locale]/` or `apps/web/app/[locale]/` |
| Invoice schema, query, action, or UI                                 | `apps/dashboard/features/invoices/`                        |
| Server request or error handling shared by features                  | `apps/dashboard/lib/`                                      |
| Dashboard route, navigation, permission, auth, or site configuration | `apps/dashboard/config/`                                   |
| Translation                                                          | App-local `messages/<locale>/<namespace>.json`             |
| Shared shadcn component                                              | `packages/ui/src/components/`                              |
| Auth provider implementation                                         | `packages/auth/src/providers/<id>/`                        |
