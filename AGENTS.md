<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Working in next-foundry

## Read before editing

1. Open the [task index](docs/00-start-here.md). Read the first guide for your task and the guides for each affected area. Check the target app's `AGENTS.md`.
2. For a new feature, start with [project structure](docs/01-project-structure.md), [testing strategy](docs/02-testing-strategy.md) and [the feature guide](docs/03-adding-a-feature.md).
3. For documentation, reports, README files and commit text, follow the [writing standard](docs/15-writing-standard.md). Keep the task index current when a guide moves.
4. Inspect the current code and tests. Distinguish illustrative features from shipped behavior. Preserve unrelated changes.

## Workspace rules

- Use pnpm and Turborepo. Keep runnable apps in `apps/*` and shared packages in `packages/*`. Do not nest packages.
- Install dependencies where the code imports them. Keep root dependencies for workspace tooling. The root `tsconfig.json` extends the shared base. Keep app settings in the app.
- Import workspace packages through `exports`. Do not add TypeScript path aliases or `transpilePackages` for workspace dependencies. Turbopack compiles them directly.
- Import Base UI primitives only inside `packages/ui`. Apps use `@workspace/ui/components/*`.
- Keep the static shell visible with Cache Components and partial prefetching. Put request-time work under a local `<Suspense>` boundary. Never add a page-wide loading state or `loading.tsx`.
- Use `"use cache"` with `cacheLife` for cached reads. Follow the [data guide](docs/05-data-fetching.md) for scope and invalidation.
- Edit skills in `.agents/skills/`. The install step runs `pnpm skills:sync` to generate `.claude/skills/`.

## Work records

Use the paths in [the SDLC configuration](.claude/sdlc.json). Keep deferred issues in [the debt register](docs/work/debt.md) and dated artifacts under `docs/work/`. Keep both outside the numbered guides.

## Verify the outcome

Run targeted tasks with `pnpm turbo run <task> --filter=<package>`. For a fix, reproduce the defect first. Cover new logic with a check that exposes the failure. Reuse or extend tests before adding cases. Preserve independent evidence for separate risks.

Run `pnpm check` and `pnpm build` before handoff. Follow [Contributing](CONTRIBUTING.md#run-the-checks) for browser tests and [Review instructions](REVIEW.md) for the final review. Report unverified behavior.
