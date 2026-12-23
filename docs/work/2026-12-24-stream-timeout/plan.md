# Plan: request timeout and streamed responses

Spec: [spec.md](spec.md). Record: none.

1. Add failing tests to `apps/dashboard/lib/__tests__/http.test.ts` against a real HTTP server for requirements 1 to 5.
2. Change `apps/dashboard/lib/http.ts`. Run the test file.
3. Correct `docs/05-data-fetching.md`. Follow the writing standard.
4. Build the dashboard with a temporary streaming route and a temporary cached page. Check a stream longer than 10 seconds and a cached read without a backend. Remove both.
5. Run `pnpm check` and `pnpm build`, then the review.

Risk: a changed failure path for expired sessions. The existing `onUnauthorized` tests cover it.
