# Design lab: a removable app for testing the design system

Lane L. Goal: a throwaway app where the owner can sit down and test the design system (tokens, components, whole screens) against the real `@workspace/ui`, copied from shadcn's own demos. Removing it must leave no trace.

## Requirements

1. One new app, `apps/design-lab` (name `design-lab`, port 3004). Everything lives inside that folder. No other package or app imports from it. Remove it with: delete the folder, run `pnpm install`, delete its row in the root README. That is the whole removal procedure, written in `apps/design-lab/README.md`.
2. English only, no auth, no i18n, no backend, fake data inline. Uses `@workspace/ui` only (all 63 shadcn components are installed there). If a copied demo needs a primitive that `packages/ui` lacks, say so in the notes instead of adding it. Do not edit `packages/ui`.
3. Screens (each is a route; `/` is a plain index of links):
   - `/components`: the showcase from https://ui.shadcn.com/create (a grid of every component in realistic cards: buttons, forms, cards, tables, dialogs, menus, tabs, charts, calendar, etc., as in the create preview).
   - `/dashboard`: app shell (sidebar, header, breadcrumb, user menu) with KPI cards, charts, a data table. Base it on shadcn blocks `dashboard-01` and the sidebar blocks.
   - `/landing`: hero, logos, features, pricing, testimonials, FAQ, CTA, footer.
   - `/auth`: sign in, sign up, forgot password, OTP (shadcn `login-*`, `signup-*`, `otp-*` blocks).
   - `/charts`: every chart type from https://ui.shadcn.com/charts (area, bar, line, pie, radar, radial, tooltips).
   - `/settings`: forms and settings layouts (profile, account, notifications, billing).
   - `/data`: a data table with sorting, filtering, pagination, row actions, empty and loading states.
   - `/states`: empty, error, 404, loading skeletons, toasts, alerts, dialogs and sheets.
4. A theme panel on every screen, like the customizer on /create: base color, accent, radius, font (sans), light/dark, and a reset. It sets CSS variables on the document root and stores the choice in localStorage. It must not write to any file of the repo. A "copy CSS" button prints the resulting variables so the owner can paste them into `packages/ui/src/styles/globals.css` when happy.
5. Source of truth: https://github.com/shadcn-ui/ui (apps/v4: `app/(create)`, `registry/**/blocks`, `examples`, `charts`), https://ui.shadcn.com/create, /blocks, /charts/area. It is MIT: keep a short `LICENSE-NOTICE` in the app folder and a one-line origin comment at the top of each copied file. Prefer `pnpm dlx shadcn@latest add <block> --cwd apps/design-lab` style copying from the registry, or reading the repo through WebFetch, and adapt imports to `@workspace/ui/components/*`. Read the repo's CLAUDE.md/AGENTS.md first.
6. Keep the codebase conventions: Next.js here is not the one you know (read node_modules/next/dist/docs, Cache Components, `params` under Suspense). Group by screen: `app/<screen>/page.tsx` plus `components/<screen>/*`; shared bits in `components/lab/*` (theme panel, screen frame). No domain wording.
7. Lint and format: `pnpm check` must pass. The copied demos may need the same vendored-code relaxations as `packages/ui` in `oxlint.config.ts`: add one override for `apps/design-lab/**` with a reason, and list it in the removal steps. Never weaken a rule elsewhere.
8. Ports: add 3004 to docs/reference.md's port table and the README table (one row, marked removable). Do not add the app to the Dockerfile, compose or CI matrix.

## Verification (must be shown, not claimed)

- `pnpm check` and `pnpm --filter design-lab build` pass.
- Start the app, open every route at 1440 and 390 px in light and dark with Playwright (or the Claude in Chrome tools), save screenshots under the scratchpad, confirm no console errors and that the theme panel changes the page live and survives a reload.
- Do the removal procedure on a throwaway copy (git stash or a scratch worktree): after deleting the folder, `pnpm install` and `pnpm check` still pass. Report the result.

## Out of scope

Anything in `apps/web`, `apps/dashboard`, `apps/docs`, `packages/*` beyond the two doc rows above and the one oxlint override.
