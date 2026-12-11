<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Monorepo conventions

- pnpm workspace + Turborepo. `apps/*` are runnable, `packages/*` are shared (`@workspace/*`). Do not nest packages.
- Run tasks via `pnpm turbo run <task> [--filter=<pkg>]`; verify with `pnpm check` and `pnpm build` (`verify` does not build: `build` runs in CI or by hand).
- Dependencies go in the package that uses them; root holds only repo tooling. No root `tsconfig.json`.
- Turbopack compiles workspace packages automatically; do not add `transpilePackages` for them.
- Import workspace packages through their `exports` (e.g. `@workspace/ui/components/button`); do not add tsconfig `paths` for them.
- Cache Components (`cacheComponents` + `partialPrefetching`) are enabled in `apps/dashboard/next.config.ts`. Wrap runtime APIs (`cookies()`, `headers()`, `params`, `searchParams`) in `<Suspense>`; use `"use cache"` + `cacheLife` for cached data.
- UI primitives (Base UI) are imported only inside `packages/ui`. Apps import `@workspace/ui/components/*`.
- See `CONTRIBUTING.md` for details.

# Read the doc before changing the area

The docs in `docs/` are the single source of truth for `apps/dashboard`; `apps/web` is the public site. Open the matching one first:

| Working on                                                               | Read                                                                       |
| :----------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| Adding a feature end to end (file order, shapes, checklist)              | `docs/adding-a-feature.md`                                                 |
| Folder layout, feature slices, ESLint boundaries, extracting `packages/` | `docs/project-structure.md` (summary: `apps/dashboard/features/README.md`) |
| Data fetching, caching, mutations, Server Actions                        | `docs/data-fetching.md`                                                    |
| Routes, layouts, parallel and intercepting routes                        | `docs/routing-and-layouts.md`                                              |
| UI text, locales, `[locale]` routing, number/date formatting             | `docs/internationalization.md`                                             |
| Auth, sessions, DAL, roles, `packages/auth`, provider registry, env      | `docs/authentication.md`, `docs/auth-providers.md`                         |
| Client-only shared state (Zustand)                                       | `docs/client-state.md`                                                     |
| Performance, code splitting, lazy loading, Core Web Vitals               | `docs/performance-optimization.md`                                         |
| Large uploads, SSE, telemetry, instant-navigation tests                  | `docs/advanced-patterns.md`                                                |
| Writing any doc, README, report or commit text                           | `docs/writing-standard.md`                                                 |

`.agents/skills/` is the single source of skills. `.claude/skills/` is generated from it by `pnpm skills:sync` (it runs on `pnpm install`); do not edit it.
