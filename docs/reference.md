---
title: Reference
description: Ports, scripts and environment variables of the workspace.
group: reference
---

# Reference

## Ports

| App                   | Port | Command                            |
| --------------------- | ---- | ---------------------------------- |
| `apps/dashboard`      | 3000 | `pnpm --filter dashboard dev`      |
| `apps/web`            | 3001 | `pnpm --filter web dev`            |
| `apps/docs`           | 3002 | `pnpm --filter docs dev`           |
| `apps/keycloak-theme` | 3003 | `pnpm --filter keycloak-theme dev` |
| Mock API              | 4010 | `pnpm --filter dashboard mock-api` |

## Scripts

Run these from the repository root.

| Script             | What it does                                                                |
| ------------------ | --------------------------------------------------------------------------- |
| `pnpm dev`         | Starts every app through Turborepo.                                         |
| `pnpm build`       | Builds every app. `verify` does not build, so run it in CI or by hand.      |
| `pnpm lint`        | Runs Oxlint with type-aware rules and no warnings allowed.                  |
| `pnpm format`      | Formats the repository with Oxfmt. `pnpm format:check` only checks.         |
| `pnpm typecheck`   | Runs the type check of every package.                                       |
| `pnpm test`        | Runs the unit tests of every package.                                       |
| `pnpm check`       | Runs lint, format check, type check and unit tests. Done means this passes. |
| `pnpm test:e2e`    | Runs the Playwright tests.                                                  |
| `pnpm skills:sync` | Regenerates `.claude/skills/` from `.agents/skills/`.                       |

App scripts:

| Command                                  | What it does                                                        |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `pnpm --filter dashboard mock-api`       | Serves the mock backend on port 4010.                               |
| `pnpm --filter docs registry:build`      | Builds the shadcn registry into `apps/docs/public/r/`.              |
| `pnpm --filter docs test`                | Builds the docs site, then crawls its pages and checks the content. |
| `pnpm --filter keycloak-theme build:jar` | Builds the Keycloak theme and installs the JAR.                     |

## Environment variables

| Variable                    | App       | Meaning                                                                                  |
| --------------------------- | --------- | ---------------------------------------------------------------------------------------- |
| `API_BASE_URL`              | dashboard | Backend base URL. The example points at the mock API.                                    |
| `NEXT_PUBLIC_APP_URL`       | dashboard | Public origin of the dashboard. Inlined at build time.                                   |
| `NEXT_PUBLIC_DASHBOARD_URL` | web       | Dashboard origin that links from the public site point to.                               |
| `NEXT_PUBLIC_SITE_URL`      | web       | Public origin of the site.                                                               |
| `NEXT_PUBLIC_REGISTRY_URL`  | docs      | Deployed docs origin. It feeds the install command and the hreflang URLs.                |
| `NEXT_PUBLIC_REPO_URL`      | docs      | Repository URL that links to files outside the site open.                                |
| `SKIP_ENV_VALIDATION`       | any       | Set to `1` to build without the `AUTH_*` variables.                                      |
| `AUTH_*`                    | dashboard | Provider selection and credentials. See [auth providers](auth-providers.md#environment). |

Copy `apps/dashboard/.env.example` to `apps/dashboard/.env.local` for the dashboard.
