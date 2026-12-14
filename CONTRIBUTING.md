# Contributing

Follow the [local setup](README.md#run-locally), then use the [reading guide](docs/00-start-here.md) to choose a task. Check the working tree before editing. Keep unrelated work intact.

## Choose the scope

1. Name the behavior that should change and the behavior that must stay intact.
2. Find the owning app or package, its callers and the closest tests. Follow [project structure](docs/01-project-structure.md) before moving code across packages.
3. Apply the [testing strategy](docs/02-testing-strategy.md). For a defect, reproduce it first. For new logic, write or extend a check that fails without the intended behavior.
4. Update the code, affected callers, fixtures and documentation together. Follow the [writing standard](docs/15-writing-standard.md) for documentation and commit text.

## Work in the workspace

Use pnpm from the repository root. Install a dependency in the package that imports it. Use `workspace:*` for internal dependencies and expose public entry points through `exports`.

```sh
pnpm --filter dashboard add PACKAGE_NAME
pnpm turbo run test --filter=dashboard
```

Keep application settings in each app's environment files. Docker Compose reads its own root `.env`. Declare build inputs in [turbo.json](turbo.json) so a changed input invalidates cached output.

## Choose the test surface

Use existing tests when they demonstrate the changed rule. Extend a case or add one when an uncovered failure remains.

| Risk                                                 | Where to start                                                                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| A schema, calculation or permission decision changes | Run Vitest beside the owning module. Choose representative inputs and boundaries.                                   |
| A request sends the wrong token, body or error       | Check the adapter or handler at its public boundary. Use an HTTP request for a response contract.                   |
| Users cannot finish a journey across pages           | Use the affected app's Playwright suite. Keep one representative path through shared behavior.                      |
| A new route uses an existing pattern                 | Check the route's distinct behavior. Extend an existing smoke test if it can expose the failure.                    |
| A feature disappears                                 | Remove obsolete fixtures and assertions. Preserve compatibility checks for clients that still rely on the contract. |

Avoid duplicating a permission matrix in every browser and language. Verify each access rule where the application enforces it. Keep a separate integration check if the route can bypass that enforcement.

## Run the checks

Run these commands before handing off a change.

```sh
pnpm check
pnpm build
```

For browser changes, install Chromium for the affected workspace and run its tests. Substitute `dashboard` for `web` when needed.

```sh
pnpm --filter web exec playwright install chromium
pnpm turbo run test:e2e --filter=web
```

Run `pnpm test:e2e` to exercise both apps. Outside continuous integration, Playwright may reuse a running server. Stop conflicting servers or use a free `E2E_PORT` for a single app. The dashboard configuration also starts or reuses the mock API.

## Submit a change

Describe the outcome, evidence and remaining risks. Follow the [review instructions](REVIEW.md). Husky runs commitlint on commit messages. Use Conventional Commits.

The [continuous integration workflow](.github/workflows/ci.yml) runs checks, app builds and Chromium tests. It also builds and checks the Web and Dashboard containers. The optional Keycloak theme JAR has a separate [build procedure](docs/13-deployment.md).
