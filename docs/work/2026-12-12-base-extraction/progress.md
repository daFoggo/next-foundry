# Progress after the first review

Done on `main` (local, nothing pushed): Oxlint and Oxfmt, pluggable auth, dashboard, web, docs i18n, keycloak theme, all shadcn components in `packages/ui`, `@workspace/brand` (mark, name, favicons), `@wrksz/themes` instead of `next-themes` (React 19 script warning), chunked token cookies, opaque tokens rejected with a clear error, custom backend tests, production-build e2e.

In flight (Orca workers): `docs-ia` (docs site restructure, spec in `docs/work/2026-12-12-docs-ia/spec.md`), `infra` (Dockerfile, compose with Keycloak, CI, `docs/deployment.md`).

Left after both merge: apply brand and `@wrksz/themes` in `apps/docs`; scoped review (R2) of web, brand, docs, auth changes; verifier run; update `review.md`; README and CONTRIBUTING pass; full `pnpm check`; handoff.
