---
title: Deployment
description: Container images, Compose profiles, the Keycloak realm and switching the auth provider.
group: guides
---

# Deployment

This page covers the container images, the Compose profiles, the Keycloak realm, and how to switch the dashboard's auth provider. The Compose setup is for local work and demos. It is not a production deployment.

## 1. Images

One root `Dockerfile` builds all three apps. Select the app with the `APP` build argument.

```sh
docker build --build-arg APP=dashboard --build-arg PORT=3000 --build-arg HEALTH_PATH=/sign-in -t next-foundry/dashboard .
docker build --build-arg APP=web --build-arg PORT=3001 -t next-foundry/web .
docker build --build-arg APP=docs --build-arg PORT=3002 -t next-foundry/docs .
```

The build runs `turbo prune <APP> --docker`, installs with `pnpm install --frozen-lockfile`, and builds the app with `output: "standalone"`. The final stage is `node:22-alpine`, pinned by digest, and runs as user `1000:1000` with `NODE_ENV=production`. A `HEALTHCHECK` requests `HEALTH_PATH` on `PORT`.

| Build argument  | Default | Meaning                                                                                         |
| --------------- | ------- | ----------------------------------------------------------------------------------------------- |
| `APP`           | none    | `dashboard`, `web`, or `docs`. Required.                                                        |
| `PORT`          | `3000`  | Port the server listens on.                                                                     |
| `HEALTH_PATH`   | `/`     | Path the health check requests. The dashboard redirects `/`, so use `/sign-in`.                 |
| `NEXT_PUBLIC_*` | unset   | Public URLs that `next build` inlines. Pass them with `--build-arg` and rebuild to change them. |

The image holds no secrets. Pass every runtime value, such as `AUTH_*` and `API_BASE_URL`, as a container environment variable. Because `docker build` sets `SKIP_ENV_VALIDATION=1` only for the build step, the server validates its environment at start and exits if a value is missing.

To update the pinned base image, run `docker buildx imagetools inspect node:22-alpine`, copy the index digest, and replace it in `NODE_IMAGE` in `Dockerfile` and `deploy/keycloak-theme/Dockerfile`. Dependabot proposes the same change weekly.

### The Content-Security-Policy is a runtime setting

`headers()` in `next.config.ts` is evaluated during `next build`, so a header built from `AUTH_ISSUER` there would freeze the issuer in the image. The dashboard sets the `Content-Security-Policy` header in `proxy.ts` on each request instead. Its `form-action` directive allows the origin of the `AUTH_ISSUER` that the container starts with. The other security headers do not depend on the environment and stay in `next.config.ts`.

## 2. Environment

Copy `.env.example` to `.env`. Compose reads it for every profile. The values in the example are development values.

| Variable                                                                    | Used by            | Meaning                                                              |
| --------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------- |
| `MOCK_JWT_SECRET`                                                           | `mock` profile     | Secret that `mock-api` signs tokens with and the dashboard verifies. |
| `KEYCLOAK_ADMIN_USER`, `KEYCLOAK_ADMIN_PASSWORD`                            | `keycloak` profile | Admin console login for the master realm.                            |
| `KEYCLOAK_DB_PASSWORD`                                                      | `keycloak` profile | Password of the Keycloak Postgres user.                              |
| `DASHBOARD_CLIENT_SECRET`                                                   | `keycloak` profile | Secret of the confidential client `dashboard`.                       |
| `KEYCLOAK_LOGIN_THEME`                                                      | `keycloak` profile | Realm login theme: `keycloak.v2` or `foundry`.                       |
| `KEYCLOAK_HOST`                                                             | `keycloak` profile | Hostname for Keycloak. Default: `keycloak`.                          |
| `DASHBOARD_PORT`, `WEB_PORT`, `DOCS_PORT`, `KEYCLOAK_PORT`, `MOCK_API_PORT` | all                | Published host ports.                                                |

Compose stops with an error when a required secret is missing. `.env` is ignored by Git and by `.dockerignore`.

## 3. Compose profiles

| Profile    | Services                                           | Start with                                       |
| ---------- | -------------------------------------------------- | ------------------------------------------------ |
| `mock`     | `mock-api`, `dashboard-mock` (`AUTH_PROVIDER=jwt`) | `docker compose --profile mock up -d --wait`     |
| `keycloak` | `keycloak-db`, `keycloak`, `dashboard-keycloak`    | `docker compose --profile keycloak up -d --wait` |
| `sites`    | `web`, `docs`                                      | `docker compose --profile sites up -d --wait`    |
| `theme`    | `keycloak-theme` (one-shot jar copy)               | add `--profile theme` to the `keycloak` command  |

Run one of `mock` or `keycloak` at a time, because both publish the dashboard on `DASHBOARD_PORT`. Each service waits for its dependencies with `depends_on: condition: service_healthy`. Stop a profile and delete its data with `docker compose --profile <name> down -v`.

In the `mock` profile, sign in as `admin`, `member`, or `viewer`. The password equals the username.

The `keycloak` profile has no backend. `dashboard-keycloak` reads `API_BASE_URL` from `.env` (default `http://localhost:4010`), and `mock-api` rejects Keycloak tokens. Point `API_BASE_URL` at your own API, or expect the invoice list to fail after sign-in.

### Reach Keycloak by its compose hostname

The dashboard container and your browser must use the same issuer URL, because the token's `iss` claim must equal `AUTH_ISSUER`. The issuer is `http://keycloak:8080/realms/foundry`. Containers resolve `keycloak` through the Compose network. Add this line to your hosts file so that the browser resolves it too:

```text
127.0.0.1 keycloak
```

## 4. Keycloak realm

`--import-realm` loads `deploy/keycloak/realm.json` when Keycloak first starts on an empty database. Edit the file and run `down -v` to import it again.

| Item                      | Value                                                                                                                       |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Realm                     | `foundry`. Self-registration is on, `registrationEmailAsUsername` is off, and email verification is off.                    |
| Roles                     | Realm roles `admin`, `member`, and `viewer`. New users get `viewer`. The access token carries them in `realm_access.roles`. |
| Client `dashboard`        | Confidential. Authorization code with PKCE (S256) and the password grant. The secret is `DASHBOARD_CLIENT_SECRET`.          |
| Client `dashboard-public` | Public. Authorization code with PKCE only. Use it with no `AUTH_CLIENT_SECRET`.                                             |
| Redirect URIs             | `/auth/callback` on `DASHBOARD_URL`. Logout may return to `/sign-in` and `/vi/sign-in`.                                     |

The realm has three users. These passwords are development values that anyone with the repository can read.

| Username | Password | Role     |
| -------- | -------- | -------- |
| `admin`  | `admin`  | `admin`  |
| `member` | `member` | `member` |
| `viewer` | `viewer` | `viewer` |

These match the roles of the mock API users in `apps/dashboard/config/permissions.ts`.

### Login theme

`apps/keycloak-theme` builds a jar with Maven. Build it and mount it through Compose:

1. Set `KEYCLOAK_LOGIN_THEME=foundry` in `.env`.
2. Run `docker compose --profile keycloak --profile theme up -d --build --wait`.

The `keycloak-theme` service builds the jar in a Node and Maven image, copies it into the `keycloak-providers` volume, and exits. Keycloak mounts that volume at `/opt/keycloak/providers`. Without the `theme` profile, leave `KEYCLOAK_LOGIN_THEME=keycloak.v2`.

## 5. Switch the auth provider

The dashboard picks its provider from `AUTH_PROVIDER` at start. Change the variable and the variables that provider reads. No rebuild is needed. [Auth providers](auth-providers.md) lists all of them.

| Goal                          | Set                                                                                                                    |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Mock backend (`jwt`)          | `AUTH_PROVIDER=jwt`, `AUTH_JWT_SECRET`, `AUTH_JWT_LOGIN_URL`, `AUTH_JWT_LOGIN_FORMAT`                                  |
| Keycloak, confidential client | `AUTH_PROVIDER=keycloak`, `AUTH_ISSUER`, `AUTH_CLIENT_ID=dashboard`, `AUTH_CLIENT_SECRET`                              |
| Keycloak, public client       | `AUTH_PROVIDER=keycloak`, `AUTH_ISSUER`, `AUTH_CLIENT_ID=dashboard-public`, and no `AUTH_CLIENT_SECRET`                |
| Another OpenID Connect issuer | `AUTH_PROVIDER=oidc`, `AUTH_ISSUER`, `AUTH_CLIENT_ID`, `AUTH_CLIENT_SECRET`. The issuer must return JWT access tokens. |

Add `AUTH_GRANTS=password` to show the password form with Keycloak. The public client does not allow that grant.
