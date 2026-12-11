---
paths:
  - "apps/dashboard/app/**"
  - "apps/web/app/**"
  - "apps/dashboard/config/**"
---

# Routes and pages: rules an agent must not miss

Source of truth: docs/routing-and-layouts.md and docs/adding-a-feature.md. `next build` (CI) catches some of these; you will not see them in `pnpm check`.

- `app/` only composes: never `await` `cookies()`, `headers()`, `params` or `searchParams` at the top of a page or layout; await them in a child inside `<Suspense>`.
- Suspense fallbacks for content are a sized skeleton, never `fallback={null}`.
- Layouts never authorize; the query does. `proxy.ts` only redirects optimistically.
- A new route: path in `config/routes.ts` (+ `PROTECTED_PREFIXES` if outside `/dashboard`), an entry in `config/navigation.ts` with the permission that shows it, one Playwright smoke in `e2e/`.
- Every parallel-route slot (`@slot`) has a `default.tsx`; `error.tsx` is a Client Component.
- Route handlers live outside `[locale]` and pick the language from `NEXT_LOCALE` (`i18n/cookie-locale.ts`).
