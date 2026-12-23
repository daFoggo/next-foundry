---
title: Deployment
description: Container images, Compose profiles, the Keycloak realm and switching the auth provider.
---

# Deployment

Use Docker Compose for local development and demos. Run commands from the repository root with Docker and the Compose plugin installed. To start with the mock backend, [prepare the environment](#2-environment) and [start the mock profile](#3-compose-profiles).

> The sample credentials are public. Keep this setup on a trusted development machine. The dashboard sign-in page shows a heading without a form.

## 1. Images

One root `Dockerfile` builds both Next.js apps. Select the app with the `APP` build argument.

```sh
docker build --build-arg APP=dashboard --build-arg PORT=3001 --build-arg HEALTH_PATH=/sign-in -t next-foundry/dashboard .
docker build --build-arg APP=web --build-arg PORT=3000 -t next-foundry/web .
```

The build runs `turbo prune <APP> --docker`, installs with `pnpm install --frozen-lockfile`, and builds the app with `BUILD_STANDALONE=1`, which sets `output: "standalone"`. The final stage is `node:22-alpine`, pinned by digest, and runs as user `1000:1000` with `NODE_ENV=production`. The health check requests `HEALTH_PATH` on `PORT`. Use these build arguments to select the app and its public addresses.

| Build argument  | Default | Meaning                                                                                         |
| --------------- | ------- | ----------------------------------------------------------------------------------------------- |
| `APP`           | none    | `dashboard` or `web`. Required.                                                                 |
| `PORT`          | `3001`  | Port the server listens on.                                                                     |
| `HEALTH_PATH`   | `/`     | Path the health check requests. The dashboard redirects `/`, so use `/sign-in`.                 |
| `NEXT_PUBLIC_*` | unset   | Public URLs that `next build` inlines. Pass them with `--build-arg` and rebuild to change them. |

Set `NEXT_PUBLIC_APP_URL` for the dashboard and `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_DASHBOARD_URL` for the public site. The site also accepts `NEXT_PUBLIC_THEME_URL`. Pass `AUTH_*` and `API_BASE_URL` at runtime. The Dockerfile sets `SKIP_ENV_VALIDATION=1` only during the build.

A plain `pnpm build` creates no standalone output. On Windows, Turborepo restores the symlinks in that output broken, and the next build stops with `os error 123`. If an older build left your checkout in that state, delete `apps/web/.next` and `apps/dashboard/.next` once.

To update the base image, inspect the index digest and replace it in `NODE_IMAGE` in both `Dockerfile` and `deploy/keycloak-theme/Dockerfile`.

```sh
docker buildx imagetools inspect node:22-alpine
```

### The Content-Security-Policy is a runtime setting

Next.js evaluates `headers()` in `next.config.ts` during the build. The dashboard proxy sets `Content-Security-Policy` on each matching request so `form-action` includes the runtime `AUTH_ISSUER` origin. The other security headers stay in `next.config.ts`.

## 2. Environment

If the repository root has no `.env`, copy `.env.example` to `.env`. Compose reads this file for every profile. Keep the required secrets even when starting a single profile.

| Variable                                                       | Used by            | Meaning                                                              |
| -------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------- |
| `MOCK_JWT_SECRET`                                              | `mock` profile     | Secret that `mock-api` signs tokens with and the dashboard verifies. |
| `KEYCLOAK_ADMIN_USER`, `KEYCLOAK_ADMIN_PASSWORD`               | `keycloak` profile | Admin console login for the master realm.                            |
| `KEYCLOAK_DB_PASSWORD`                                         | `keycloak` profile | Password of the Keycloak Postgres user.                              |
| `DASHBOARD_CLIENT_SECRET`                                      | `keycloak` profile | Secret of the confidential client `dashboard`.                       |
| `KEYCLOAK_LOGIN_THEME`                                         | `keycloak` profile | Realm login theme: `keycloak.v2` or `foundry`.                       |
| `KEYCLOAK_HOST`                                                | `keycloak` profile | Hostname for Keycloak. Default: `keycloak`.                          |
| `DASHBOARD_PORT`, `WEB_PORT`, `KEYCLOAK_PORT`, `MOCK_API_PORT` | all                | Published host ports.                                                |

Compose stops with an error when a required secret is missing. `.env` is ignored by Git and by `.dockerignore`.

## 3. Compose profiles

Choose one dashboard profile. Both publish port `3001` by default. The `sites` profile can run alongside either dashboard.

| Profile    | Services                                        | Default address                                                                          |
| ---------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `mock`     | `mock-api`, `dashboard-mock`                    | [Dashboard](http://localhost:3001) and [mock health check](http://localhost:4010/health) |
| `keycloak` | `keycloak-db`, `keycloak`, `dashboard-keycloak` | [Dashboard](http://localhost:3001) and [Keycloak](http://keycloak:8080)                  |
| `sites`    | `web`                                           | [Public site](http://localhost:3000)                                                     |
| `theme`    | `keycloak-theme`                                | The service copies the theme into a volume and exits.                                    |

Start the mock dashboard and public site together. Omit `--profile sites` to run only the mock dashboard and backend.

```sh
docker compose --profile mock --profile sites up -d --build --wait
docker compose --profile mock --profile sites ps
```

Open the dashboard in a signed-out browser. Expect a redirect to `/sign-in` and a **Dashboard** heading. The mock health check returns `{"ok":true}`. The mock login endpoint accepts the [development accounts](#4-keycloak-realm).

To stop these services while keeping volumes, run the following command.

```sh
docker compose --profile mock --profile sites down
```

### Reach Keycloak by its compose hostname

The dashboard container and browser must use the same issuer URL. The token's `iss` claim must equal `AUTH_ISSUER`. The issuer is `http://keycloak:8080/realms/foundry`. Containers resolve `keycloak` through the Compose network. Add this line to your hosts file so that the browser resolves it too.

```text
127.0.0.1 keycloak
```

Start Keycloak and the dashboard after you save the hosts file.

```sh
docker compose --profile keycloak up -d --build --wait
```

This profile includes no application backend. Set `API_BASE_URL` in the root `.env` to a backend that accepts Keycloak tokens. The default `http://localhost:4010` points inside the dashboard container. The mock backend rejects Keycloak tokens.

## 4. Keycloak realm

`--import-realm` loads `deploy/keycloak/realm.json` when Keycloak first starts on an empty database. For an existing realm, apply changes in the Keycloak admin console. The file sets these defaults on first import.

> Adding `-v` to `docker compose down` deletes project volumes, including the Keycloak database. Only reset disposable data after you have saved any changes you need.

| Item                      | Value                                                                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Realm                     | `foundry`. Self-registration is on, `registrationEmailAsUsername` is off, and email verification is off.                                             |
| Roles                     | Realm roles `admin`, `member`, and `viewer`. New users get `viewer`. The access token carries them in `realm_access.roles`.                          |
| Client `dashboard`        | Confidential. Authorization code with Proof Key for Code Exchange (PKCE) using S256 and the password grant. The secret is `DASHBOARD_CLIENT_SECRET`. |
| Client `dashboard-public` | Public. Authorization code with PKCE only. Use it with no `AUTH_CLIENT_SECRET`.                                                                      |
| Redirect URIs             | `/auth/callback` on `DASHBOARD_URL`. Logout may return to `/sign-in` and `/vi/sign-in`.                                                              |

The realm has three users. These passwords are development values that anyone with the repository can read.

| Username | Password | Role     |
| -------- | -------- | -------- |
| `admin`  | `admin`  | `admin`  |
| `member` | `member` | `member` |
| `viewer` | `viewer` | `viewer` |

The mock backend defines the same accounts in `apps/dashboard/scripts/mock-api.mjs`. The dashboard maps their roles to [invoice permissions](07-authentication.md#3-permissions).

### Login theme

To use the optional Java archive (JAR), set `KEYCLOAK_LOGIN_THEME=foundry` in the root `.env` before the first realm import. Build and start both profiles together.

```sh
docker compose --profile keycloak --profile theme up -d --build --wait
```

For an existing realm, select `foundry` as the login theme in the admin console after installing the archive.

The `keycloak-theme` service builds the JAR in a Node and Maven image, copies it into the `keycloak-providers` volume, and exits. Keycloak mounts that volume at `/opt/keycloak/providers`. Without the `theme` profile, leave `KEYCLOAK_LOGIN_THEME=keycloak.v2`.

## 5. Switch the auth provider

For a standalone container, set the runtime variables below and recreate the container. Compose sets `AUTH_PROVIDER` in each dashboard service, so changing that variable in `.env` alone has no effect. Use the corresponding profile or override its service environment. See [auth providers](08-auth-providers.md) for optional settings.

| Goal                          | Set                                                                                                                                                                  |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mock backend (`jwt`)          | `AUTH_PROVIDER=jwt`, `AUTH_JWT_SECRET`, `AUTH_JWT_LOGIN_URL`, `AUTH_JWT_LOGIN_FORMAT`                                                                                |
| Keycloak, confidential client | `AUTH_PROVIDER=keycloak`, `AUTH_ISSUER`, `AUTH_CLIENT_ID=dashboard`, `AUTH_CLIENT_SECRET`                                                                            |
| Keycloak, public client       | `AUTH_PROVIDER=keycloak`, `AUTH_ISSUER`, `AUTH_CLIENT_ID=dashboard-public`, and no `AUTH_CLIENT_SECRET`                                                              |
| Another OpenID Connect issuer | `AUTH_PROVIDER=oidc`, `AUTH_ISSUER`, `AUTH_CLIENT_ID`, and `AUTH_CLIENT_SECRET` for confidential clients. The issuer must return JSON Web Token (JWT) access tokens. |

The Keycloak profile sets `AUTH_GRANTS=password` for the confidential client. The public client disables this grant. Neither setting adds a form to the dashboard.
