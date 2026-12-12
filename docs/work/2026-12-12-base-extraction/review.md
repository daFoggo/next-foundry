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

## R1 (full) on the delta since a23639b

Findings: 1 Must, 2 Should, 3 Minor.

- Must 1, docs image lacked `docs/`: fixed. The `build` stage copies `/app/docs`; the CI docker job publishes the port and checks `/engineering/adding-a-feature` for the docs image.
- Should 2, `Suspense fallback={null}` in the dashboard layout: fixed with a sized Skeleton.
- Should 3, `registryDependencies` use shadcn default names: Ruling: kept. The block imports `@workspace/ui/components/*`, so the monorepo primitives are the source and a foreign project must adjust imports; `docs/add-a-block.md` already says so. Cost if wrong: an outside install gets the default shadcn primitives until imports are adjusted.
- Minor 4, stale docs-site paragraph in `docs/internationalization.md`: fixed.
- Minor 5, leftovers (`NavItem.icon`, `lucide-react` in web and dashboard, `common.theme`, `group` in `docs/deployment.md`): removed.
- Minor 6, tracked `apps/web/test-results/.last-run.json`: untracked.

Not checked by the reviewer, and not by me: standalone trace of `ComponentPreview`'s `readFile`; request header size with large chunked Keycloak tokens. R2 not run; no Must or Should is open.

## R2 (full, base 2dbdee1, snapshot c2d4ad7): 0 Must, 1 Should, 2 Minor

- Should: `performance-optimization.md` font sample and reason were stale (`subsets` only controls preload). Fixed: sample shows `["latin", "vietnamese"]`, text explains the preload-only effect.
- Minor: `data-fetching.md` timeout now "about 54 seconds" (Next `use-cache.md`). Fixed.
- Minor: `design/system/index.vi.mdx` gained the Pages list. Fixed.
- Ruling: new Design pages without vi twins — they fall back to English by design — cost if wrong: Vietnamese readers see English on four pages.
- Not run: `sdlc:verifier` (lane M; UI verified in browser earlier).
