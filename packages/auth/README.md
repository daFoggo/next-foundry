# @workspace/auth

Session and sign-in for the apps. Exports: `./config`, `./errors`, `./permissions`, `./types`, `./server`, `./proxy`.

- `AUTH_PROVIDER` picks an entry of the registry (`src/registry.ts`): `oidc` (any OpenID Connect provider, by discovery), `keycloak` (OIDC plus identity provider hints, account actions, realm and client roles), `jwt` (a backend that issues its own JWTs, FastAPI style).
- A provider is an `Engine` (`src/engine.ts`). Cookie handling (`server.ts`) and the session refresh (`proxy.ts`) are written once against it.
- Keycloak methods: authorization code + PKCE (login page, social, MFA, WebAuthn), password grant, device grant, client credentials, refresh, RP-initiated logout. Grants beyond the redirect flow are opt-in with `AUTH_GRANTS`.
- Every call to the identity provider has a timeout (`AUTH_TIMEOUT_MS`). `AuthError.expected` marks what is safe to show.
- Roles come from the verified access token (`AUTH_ROLES_CLAIM`); `definePermissions` turns a role matrix into `can(roles, permission)`.

Variables and the contract: [docs/auth-providers.md](../../docs/auth-providers.md), [docs/authentication.md](../../docs/authentication.md).
