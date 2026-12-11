# Plan: next-foundry base

Approval: delegated. Standards: pnpm only; `docs/` rules; `.claude/sdlc.json` riskyPaths = auth, dal, http, env, proxy.

| #   | Task                                                               | Owner                      | Proof                                                              |
| --- | ------------------------------------------------------------------ | -------------------------- | ------------------------------------------------------------------ |
| 1   | sdlc, AGENTS/CLAUDE, rules, skills trim                            | main (done)                | commits 4d28986..d7800fd                                           |
| 2   | eslint-config port                                                 | main (done)                | lint green                                                         |
| 3   | `packages/auth`: core + providers as folders (oidc, keycloak, jwt) | main (done)                | 40 vitest tests, `pnpm check` green                                |
| 4   | `apps/keycloak-theme` neutral                                      | worker A (done, merged)    | `pnpm --filter keycloak-theme build` green, no "wattprint" in tree |
| 5   | `docs/*.md` port + `docs/auth-providers.md`                        | worker B (done, merged)    | `git grep -i -E "wattprint                                         | hairline | tabler"` empty in docs/, links resolve |
| 6   | `apps/dashboard` skeleton + invoices + mock API                    | main                       | `pnpm check`, e2e smoke                                            |
| 7   | `apps/web` neutral site, `config/site.ts`                          | main                       | `pnpm check`                                                       |
| 8   | Dockerfile, compose (Keycloak), CI                                 | worker C (Claude, after 6) | `docker build` or hadolint-level review, CI yaml lint              |
| 9   | Fumadocs headless site, ComponentPreview, cookbook                 | worker D (Claude, running) | `pnpm --filter docs build`                                         |

Task 3 API (for docs): `defineAuthProvider({ id, schema, create })`, `resolveAuth(providers)`, `getAuthProvider(auth, options)`, `updateSession(request, options, auth)`, `definePermissions(matrix)`; provider kit at `@workspace/auth/kit`.
Variables: `AUTH_PROVIDER`, `AUTH_ISSUER`, `AUTH_CLIENT_ID`, `AUTH_CLIENT_SECRET`, `AUTH_SCOPE`, `AUTH_AUDIENCE`, `AUTH_GRANTS`, `AUTH_ROLES_CLAIM`, `AUTH_TIMEOUT_MS`; jwt: `AUTH_JWT_SECRET|AUTH_JWKS_URL`, `AUTH_JWT_ISSUER`, `AUTH_JWT_AUDIENCE`, `AUTH_JWT_LOGIN_URL`, `AUTH_JWT_LOGIN_FORMAT`, `AUTH_JWT_REFRESH_URL`, `AUTH_JWT_LOGOUT_URL`.
Review: R1 after task 6, before docs site; budget 1 full + 2 scoped.

Tooling decision: Oxlint + Oxfmt replace ESLint + Prettier (see `oxlint.config.ts`, `lint/`). Provider kit is internal to `@workspace/auth`; providers are `@workspace/auth/providers/<id>`.
Refresh happens only in `proxy.ts`; `verifySessionFresh` asks the provider when it can and never refreshes.
