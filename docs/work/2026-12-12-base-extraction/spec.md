# Spec: next-foundry base

Approval: delegated (see intent.md).

## Requirements

1. **Auth is pluggable.** `@workspace/auth` holds the contract, cookie/session logic, proxy refresh, permissions and the `defineAuthProvider` seam. Providers are folders in the same package (`providers/oidc` exports `oidc` and `keycloak`, `providers/jwt` exports `jwt`), imported as `@workspace/auth/providers/<id>`. An app registers the providers it ships in `config/auth.ts`; `AUTH_PROVIDER` picks one. A new provider is a new folder, one `exports` line and one entry in that list; it can move to its own package later.
2. **Keycloak methods:** code + PKCE (login page, social, MFA, WebAuthn through the login page), password grant, device grant, client credentials, refresh, RP-initiated logout; the extra grants are opt-in (`AUTH_GRANTS`).
3. **Audit fixes:** `/api` 401 answers JSON, never a redirect; the internal API address never reaches the browser; every IdP call has a timeout; sign-out deletes the per-state PKCE cookies; `AuthError.expected` replaces message matching; no dead `ruleOf`/`getErrorMessage`.
4. **Dashboard skeleton:** sign-in, callback, expired, a permission matrix (`definePermissions`), `config/navigation.ts` filtered by permission, one forbidden route, one sample feature (`invoices`) with the DAL/`server.ts`/`queries.ts`/`actions.ts` shape, a mock API for local runs and e2e.
5. **Docs** (`docs/`): adding-a-feature, data-fetching, project-structure, routing-and-layouts, internationalization, authentication, auth-providers, client-state, performance-optimization, advanced-patterns, writing-standard. English, neutral examples (invoices), no WattPrint, no Hairline.
6. **Ops:** multi-stage non-root Dockerfile (standalone), compose with Keycloak for local, CI with `permissions:`, actions pinned by SHA, prettier check, e2e smoke.
7. **Keycloak theme** neutral (no brand), builds a jar.
8. **Docs site** (Fumadocs headless, `ComponentPreview`) and cookbook: last.

## Areas of concern

- Session cookies can exceed 4 KB with a large token; documented, not chunked (debt).
- `oidc` verifies JWT access tokens only (opaque tokens are not supported); documented.
- `custom` provider contract is exercised by one test only until a real adapter exists.
