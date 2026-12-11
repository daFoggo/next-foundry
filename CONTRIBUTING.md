# Contributing

## Setup

- Node: see `.nvmrc`. Package manager: pnpm, pinned via `packageManager` in `package.json`.
- `pnpm install`, copy `apps/dashboard/.env.example` to `apps/dashboard/.env.local`, then `pnpm dev`.
- Local identity provider: `docker compose up -d keycloak` (realm `foundry`, see `docker/keycloak/README.md`).

## Conventions

- Run tasks through `turbo run <task>` (root scripts already do); use `--filter=<name>` for one package.
- Install a dependency in the package that uses it (`pnpm add x --filter dashboard`); the root only holds repo tooling.
- Internal deps use `workspace:*`. Shared code goes in `packages/`, never in an app.
- Packages expose entrypoints via `exports`; avoid barrel `index.ts` files.
- No root `tsconfig.json`; each package extends `@workspace/typescript-config`.
- Env files live in each app (`apps/dashboard/.env*`), not the root. Env vars that affect builds are declared in `turbo.json`.
- App code is feature-based: see `apps/dashboard/features/README.md`. `app/` only composes features; Oxlint enforces boundaries (warnings fail `pnpm lint`).
- Extract code into `packages/` only when a second consumer exists, it has a different deploy target, or it is published.
- Before pushing: `pnpm check`.

## Tests, commits, CI

- Unit tests use Vitest (`pnpm test`). E2E specs (Playwright, `apps/dashboard/e2e`) run with `pnpm test:e2e`; the Playwright config starts the mock API and the dev server.
- Commit messages follow Conventional Commits, enforced by commitlint through a husky `commit-msg` hook.
- CI runs `oxlint`, typecheck, test, `oxfmt --check`, build and the e2e smoke on a full-history checkout.
- Only pnpm is allowed (`only-allow` in `preinstall`).
