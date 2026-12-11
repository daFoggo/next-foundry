# Infra: containers, Compose, Keycloak realm, CI

## Decisions

- **CSP at runtime.** Next serializes `headers()` into the build output, so `AUTH_ISSUER` in `next.config.ts` froze the issuer in the image. The CSP moved to `apps/dashboard/proxy.ts` (`lib/csp.ts`, unit-tested). Proved with one image started twice: `AUTH_ISSUER` unset gave `form-action 'self'`, and `https://id.example.org/...` gave `form-action 'self' https://id.example.org`. The static security headers stay in `next.config.ts`.
- **Provider id is `jwt`**, not `json`: the task text said `json`, the registry (`apps/dashboard/config/auth.ts`) registers `jwt`.
- **Node 22**, not 24: `.nvmrc` and `engines` say 22, and 22 is still LTS. Base image pinned by the index digest from `docker buildx imagetools inspect node:22-alpine`.
- **`pnpm install --ignore-scripts`** in the image: `prepare` runs husky and `scripts/sync-skills.mjs`, which are repo tooling and absent from the pruned tree. No build needs esbuild or sharp postinstall (both ship prebuilt platform packages).
- **`HOSTNAME=0.0.0.0` in `CMD`**: Docker overwrites the `HOSTNAME` env var with the container id, so an `ENV` would bind the server to one interface only. The first health check failed for this reason.
- **`HEALTH_PATH` build arg**: the dashboard redirects `/` to an absolute `NEXT_PUBLIC_APP_URL` URL, which a container health check cannot follow. It uses `/sign-in`.
- **Keycloak hostname.** The `keycloak` provider derives its endpoints from `AUTH_ISSUER`, and the token `iss` must equal it. Browser and dashboard container therefore need one URL: `http://keycloak:8080/realms/foundry`. A compose network alias covers the container; the browser needs `127.0.0.1 keycloak` in the hosts file (documented). Changing this means changing the auth package, which was out of scope.
- **Realm values by placeholder.** `realm.json` uses `${DASHBOARD_CLIENT_SECRET}`, `${DASHBOARD_URL:...}` and `${KEYCLOAK_LOGIN_THEME:keycloak.v2}`, which Keycloak substitutes from the container environment at import. No secret is in the file.
- **Theme jar.** `keycloak-theme` (profile `theme`) builds the jar and copies it into a named volume mounted at `/opt/keycloak/providers`. Keycloak depends on it with `required: false`, so the plain `keycloak` profile does not build Maven.
- **Keycloak profile has no backend.** mock-api verifies HS256 tokens; Keycloak issues RS256. Documented in `docs/deployment.md`.
- **CI** has no secrets and pins actions by SHA (looked up with `gh api`, read-only). The `docker` job also starts each image and waits for its health check.

## Not changed

`apps/docs/app`, `content`, `components`, `registry*`. Only `output` and `outputFileTracingRoot` were added to `apps/docs/next.config.ts` and `apps/web/next.config.ts`.
