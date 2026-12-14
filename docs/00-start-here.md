# 00. Start here

Choose a task below. Read the first guide, then open the other guides only when the change touches their subject. The numbers give a reading order for a first pass.

## First visit

1. Use the [workspace README](../README.md) to start the apps. Check the language switch and dashboard link.
2. Read [01. Project structure](01-project-structure.md) to find the owner of the change. Trace one request from the route to its feature and tests.
3. Read [02. Testing strategy](02-testing-strategy.md) to decide what could break. Use [Contributing](../CONTRIBUTING.md) for the commands and review rules in this repository.

Agents should read [AGENTS.md](../AGENTS.md) and the instructions in the target app before editing. For Next.js changes, consult the guide shipped with the installed version.

## Choose a task

The first column describes the outcome. Follow each row from left to right.

| Task                                                  | Read first                                             | Then check                                                                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Plan a group of related features                      | [01. Project structure](01-project-structure.md)       | [02. Testing strategy](02-testing-strategy.md), then [03. Add a feature](03-adding-a-feature.md)                                   |
| Fix a defect                                          | [02. Testing strategy](02-testing-strategy.md)         | Reproduce the failure and follow the owning subsystem below.                                                                       |
| Add a page, redirect, layout or error boundary        | [04. Routing and layouts](04-routing-and-layouts.md)   | [06. Internationalization](06-internationalization.md) and [07. Authentication](07-authentication.md) for protected paths          |
| Read data, add an endpoint or write a mutation        | [05. Data fetching](05-data-fetching.md)               | [07. Authentication](07-authentication.md) and the [dashboard library](../apps/dashboard/lib/README.md)                            |
| Change text, locales, dates or public metadata        | [06. Internationalization](06-internationalization.md) | [Public site](../apps/web/README.md) or [dashboard configuration](../apps/dashboard/config/README.md)                              |
| Change sessions, roles or access checks               | [07. Authentication](07-authentication.md)             | [08. Auth providers](08-auth-providers.md) and [auth package](../packages/auth/README.md)                                          |
| Change a shared interface component or package export | [01. Project structure](01-project-structure.md)       | [Contributing](../CONTRIBUTING.md#work-in-the-workspace) and [shared TypeScript settings](../packages/typescript-config/README.md) |
| Add a provider or inspect Keycloak                    | [08. Auth providers](08-auth-providers.md)             | [09. Add a provider](09-add-an-auth-provider.md) or [Keycloak preview](../apps/keycloak-theme/README.md)                           |
| Decide where state belongs                            | [10. Client state](10-client-state.md)                 | [05. Data fetching](05-data-fetching.md) for server data                                                                           |
| Investigate slow rendering or a large bundle          | [11. Performance](11-performance-optimization.md)      | [12. Advanced patterns](12-advanced-patterns.md) for navigation tests, telemetry, uploads or streams                               |
| Configure containers or publish an app                | [13. Deployment](13-deployment.md)                     | [14. Reference](14-reference.md) for ports, variables and commands                                                                 |
| Review a change or retire tests                       | [Review instructions](../REVIEW.md)                    | [02. Testing strategy](02-testing-strategy.md) and the guide for the affected behavior                                             |
| Write or reorganize documentation                     | [15. Writing standard](15-writing-standard.md)         | Update this index and check incoming links.                                                                                        |

## Plan a group of features

Write down the user outcome and the shared data or permission rules. Pick one complete path through the system first. For each additional path, identify what it changes and which existing checks already protect it.

For example, invoice listing and creation use the same record shape. Reading and writing require separate permissions. A shared schema test can cover the record format. A denied write needs its own evidence that no record was created.

Use the numbered guides for current decisions. Historical work records can explain why a decision changed. They do not define current behavior.
