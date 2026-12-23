# Review: request timeout and streamed responses

Base: `2bb378e91fcfe1dec504fb7762b053ad9b33eec8`. Budget: three rounds. Used: one.

## R1, full

Verdict: ship. Must fix 0, should fix 0, minor 1.

- Minor, fixed after the round: a cancel by the caller was logged as a backend outage. `http.ts` now skips the log line. A test covers a cancel before the headers and during the body. It failed before the fix.

## Evidence

- Production build of the dashboard with a temporary route: a 13 second stream completed with status 200. When the client left after 3 seconds, the backend connection closed.
- Build without a backend, using a temporary cached page: an uncaught fetch error failed the build. A caught error produced a static page that contained the fallback. With `await io()` first, the build passed and the page was not static.
- `pnpm check`, `pnpm build` and the four dashboard browser tests passed before the minor fix. `pnpm check` and `pnpm build` ran again after it.

Not checked: a streaming feature with a real backend and session. The base has none.

`pnpm build` passed on the final code after a rebuild of `apps/web`. On Windows, a Turborepo 2.11.14 cache hit for `web` restores a broken link in `.next/standalone`, and the next `pnpm build` stops with `os error 123`. This change does not touch `apps/web` or the build configuration.
