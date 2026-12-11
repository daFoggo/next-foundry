# Review: base extraction (lane L)

Base: `bfef134` (package `sdlc-review-bfef134-f5cce98.md`, split into two scopes). Budget: 1 full + 2 scoped.

## R1 (full)

Reviewer A (packages/auth, ui, lint tooling): must=0 should=0 minor=2, verdict ship.

- Empty auth variables stopped startup: fixed (`defineAuthProvider` treats `""` as unset; test first).
- `packages/ui` still depended on the `cn` package: removed (components were also importing it; now `@workspace/ui/lib/utils`).
- Declined-to-judge item taken anyway: jwt refresh now goes through `shareRefresh` (test first). Spec text for provider packaging updated to match the plan.

Reviewer B (apps/dashboard, security of docs and theme): must=2 should=1 minor=2.

1. `.env.example` and README did not match the mock API: example now points at the mock (`json`, port 4010, shared secret); README sentence corrected.
2. Keycloak sign-up page lacked a username field: the custom page is used only when `registrationEmailAsUsername` is true; the generic page handles the rest. Checked in code and the mock, not against a live Keycloak.
3. `/auth/expired` and `/auth/callback` untested: two e2e cases added; the CSRF case was seen to fail with the guard disabled, then restored.
4. Unused code removed: `hooks/*`, `ActionResult`, `SESSION_TAG` and its `cacheTag`.
5. Currency is a select built from the schema enum.

Rulings: none. Declined items kept as designed: viewers see the "New invoice" button and reach the forbidden page (e2e covers it); no rate limit on password sign-in (the identity provider or backend owns lockout).

Verification after the fix pass: `pnpm check` 9/9, dashboard e2e 8/8 (`E2E_PORT=3100`).

## Not reviewed yet

`apps/web` (merged afterwards) and the i18n changes to `apps/docs` (worker running): they get their own scoped review before the loop closes.
