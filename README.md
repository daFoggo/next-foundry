# next-foundry

A pnpm and Turborepo workspace for authenticated Next.js dashboards.

| Path                  | What it is                                                     |
| --------------------- | -------------------------------------------------------------- |
| `apps/dashboard`      | Authenticated app with the invoice feature. Runs on port 3000. |
| `apps/web`            | Public site. Runs on port 3001.                                |
| `apps/docs`           | Documentation site (Fumadocs). Runs on port 3002.              |
| `apps/keycloak-theme` | Keycloak login theme. Runs on port 3003.                       |
| `packages/ui`         | Shared shadcn components. Import `@workspace/ui/components/*`. |
| `packages/auth`       | Auth contracts, session cookies, proxy refresh, and providers. |
| `packages/brand`      | Logo mark and name (`@workspace/brand`).                       |

The rules for each area live in [`docs/`](docs/project-structure.md). Read [`AGENTS.md`](AGENTS.md) first.

## Run the dashboard

1. Run `pnpm install`.
2. Copy `apps/dashboard/.env.example` to `apps/dashboard/.env.local`. The defaults sign in against the mock API; replace the three `localhost:4010` values and the secret to use a real backend.
3. Run `pnpm --filter dashboard mock-api` in one terminal. It serves `http://localhost:4010`, with sign-in users `admin`, `member` and `viewer` (the password equals the username).
4. Run `pnpm --filter dashboard dev` in another terminal and open `http://localhost:3000`.

## Run in containers

Copy `.env.example` to `.env`, then run `docker compose --profile mock up -d --build --wait` and open `http://localhost:3000`. The `keycloak` and `sites` profiles, the images, and the realm are in [`docs/deployment.md`](docs/deployment.md).

## Check

- `pnpm check` runs Oxlint, Oxfmt, the type check, and the unit tests.
- `pnpm --filter dashboard test:e2e` starts the mock API and the dashboard, then runs the Playwright smoke test. Set `E2E_PORT` when port 3000 is taken.
- `SKIP_ENV_VALIDATION=1 pnpm build` builds without the `AUTH_*` variables.

## Add components

Run `pnpm dlx shadcn@latest add <name> -c apps/web`. The component lands in `packages/ui/src/components`.
