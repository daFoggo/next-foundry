---
title: Workspace reference
description: Find local ports, check commands and the settings that control each app.
---

# Workspace reference

Run commands from the repository root. Use the [setup instructions](../README.md#run-locally) before the first run.

## Ports

Use `pnpm dev` to start the three apps together. The mock API runs separately.

| Service          | Default port | Start one service                                    |
| ---------------- | ------------ | ---------------------------------------------------- |
| Public site      | 3000         | `pnpm turbo run dev --filter=web`                    |
| Dashboard        | 3001         | `pnpm turbo run dev --filter=dashboard`              |
| Keycloak preview | 3002         | `pnpm turbo run dev --filter=keycloak-theme`         |
| Mock API         | 4010         | `pnpm --filter dashboard mock-api`                   |
| Keycloak server  | 8080         | Follow the [Compose instructions](13-deployment.md). |

The preview uses mock data. The Keycloak server provides the identity service.

## Scripts

The [root package](../package.json) defines these commands. A task runs only in workspaces that define it.

| Command                                  | Result                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| `pnpm check`                             | Runs lint, formatting checks, types and unit tests.                                         |
| `pnpm build`                             | Builds the Next.js apps and the Vite preview.                                               |
| `pnpm lint`                              | Runs type-aware Oxlint with zero warnings allowed.                                          |
| `pnpm format:check`                      | Checks formatting without rewriting files.                                                  |
| `pnpm format`                            | Formats files with Oxfmt.                                                                   |
| `pnpm typecheck`                         | Runs workspace type checks.                                                                 |
| `pnpm test`                              | Runs the Vitest suites.                                                                     |
| `pnpm test:e2e`                          | Runs the Web and Dashboard Playwright suites.                                               |
| `pnpm skills:sync`                       | Regenerates `.claude/skills/` from `.agents/skills/`.                                       |
| `pnpm --filter keycloak-theme build:jar` | Packages the theme. Set `KEYCLOAK_PROVIDERS_DIR` to copy the JAR into a provider directory. |

Use `pnpm turbo run <task> --filter=<package>` for one workspace. See [Contributing](../CONTRIBUTING.md) for test selection and browser setup.

## Environment variables

Use [the dashboard example](../apps/dashboard/.env.example) for local app settings and [the root example](../.env.example) for Compose. Treat `NEXT_PUBLIC_*` values as public. Rebuild after changing an inlined value.

| Variable                    | Consumer   | Purpose                                                                                |
| --------------------------- | ---------- | -------------------------------------------------------------------------------------- |
| `API_BASE_URL`              | Dashboard  | Selects the backend. The example uses the mock service.                                |
| `NEXT_PUBLIC_APP_URL`       | Dashboard  | Sets the public origin for redirects and callbacks.                                    |
| `NEXT_PUBLIC_DASHBOARD_URL` | Web        | Sets the destination of the dashboard link.                                            |
| `NEXT_PUBLIC_SITE_URL`      | Web        | Sets the origin for canonical links and the sitemap.                                   |
| `NEXT_PUBLIC_THEME_URL`     | Web        | Sets the preview link. Without it, the link appears only in development.               |
| `AUTH_*`                    | Dashboard  | Configures the [selected provider](08-auth-providers.md).                              |
| `SKIP_ENV_VALIDATION`       | Build      | Set to `1` to build without provider credentials. Supply the real settings at runtime. |
| `BUILD_STANDALONE`          | Build      | Set to `1` to create the standalone server output. The Dockerfile sets it.             |
| `E2E_PORT`                  | Playwright | Selects a port for a single app's test server.                                         |

Check [turbo.json](../turbo.json) when adding an input that affects cached tasks. Keep secrets out of public variables.
