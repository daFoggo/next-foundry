# Bootstrap decisions (2026-12-12)

Command: `npx shadcn@latest init --preset b2 --template next --monorepo --rtl --pointer -n next-mono-base -y`

## What was done

- Scaffold from shadcn. Its `npm install` failed (404 on `eslint-scope`), so the project was moved to pnpm 12.14 by hand: `pnpm-workspace.yaml`, `workspace:*` deps, `packageManager`, no `package-lock.json`.
- Next.js 16.4.6 -> 16.5.1 (npm `latest`, 2026-12-11). 16.5 post: https://nextjs.org/blog/next-16-5
- Added `button` with `shadcn add`; it did not write its dependencies, so `class-variance-authority`, `cn`, `@base-ui/react` were added to `packages/ui/package.json` by hand.
- Verified: `turbo run lint typecheck build` passes (4 + 1 tasks).

## Things to know

- The first `init` (no `--base`, `npm install` failed midway) left `globals.css` without the theme. Rebuilt from a clean `init --preset b2 --base base`, then converted to pnpm and Next 16.5.1.
- `apps/web/next.config.ts` still has `transpilePackages: ["@workspace/ui"]`; the old repo rule says Turbopack does not need it.
- No `minimumReleaseAge` in `pnpm-workspace.yaml` (16.5.1 is under 48 h old). Add it back once the version ages.
- Next.js security release scheduled 2026-12-15: https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026

## Roadmap

1. Clean base: port the keep list from `wattprint-nextjs/docs/work/2026-12-12-base-extraction/audit.md` (dashboard route/permission skeleton, auth as generic JWT/OIDC + Keycloak, keycloak-theme neutral, lint rules, docs).
2. Primitive decision: Base UI vs Radix (this scaffold is Radix).
3. Own registry in shadcn style; source components rewritten onto shared primitives.
4. Fumadocs site: code standard, UI patterns, laws of UX, with live demos.
5. Swap-readiness for UI SDK (later): primitive imports only inside `packages/ui`, `render` not `asChild`, thin wrappers for Select/Slider/Accordion/ToggleGroup/Calendar, behaviour tests. Adopt when UI SDK is stable.
