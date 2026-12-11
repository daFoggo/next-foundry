---
paths:
  - "apps/dashboard/features/**/*.ts"
  - "apps/dashboard/lib/**/*.ts"
---

# Dashboard data: rules an agent must not miss

Source of truth: docs/adding-a-feature.md and docs/data-fetching.md. ESLint already checks boundaries, `server-only`, `use server`, `cacheLife` and barrels.

- A failed backend request throws (`apiFetch` → `ApiError`); it never becomes `[]`, `null` or fallback data. An exception needs a comment naming the reason and goes in `docs/debt.md`.
- `server.ts` parses every response with the Zod DTO and returns only the fields the UI needs. Unknown endpoint: read the backend's OpenAPI export, never guess.
- Authorize next to the data (`requirePermission` / `verifySession` in the query or action), never in a layout.
- Actions are public endpoints: authorize → Zod-validate → write → `refresh()` → `redirect`.
- Per-user data stays fresh: `React.cache` for render dedupe. Never a token, email or other secret as a cache argument or tag; use stable ids.
- Prefer `io()` over `connection()`; read the clock once after `await io()`, never a bare `new Date()` in a cached scope.
- A Route Handler under `/api` answers errors as JSON (`respondError`), never a redirect.
- New logic in schemas/server/actions gets a Vitest case in `features/<name>/__tests__/` (`vi.mock("server-only", () => ({}))`).
