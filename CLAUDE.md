@AGENTS.md

# Working rules

- State assumptions; ask when a request has several readings. Read `node_modules/next/dist/docs/` before writing Next code.
- Minimum code that solves the request. No unrequested features, no speculative config, no extraction to `packages/` without a second consumer.
- Touch only what the request needs; match the surrounding style.
- Done means `pnpm check` passes; UI and auth changes are also exercised in a running app. Report what was not verified.
- pnpm only (`pnpm dlx`, never npx). Conventional Commits, no attribution lines. Commit or push only when asked.
- Lane L work leaves notes in `docs/work/<date>-<slug>/`; debt goes in `docs/debt.md`.
