# Dashboard features

Keep each business feature in its own folder. Start with the files the feature needs.

| Example                                        | What to reuse                                                                                        |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [Invoice schemas](invoices/schemas.ts)         | Define Zod schemas and infer types for inputs and responses.                                         |
| [Invoice server functions](invoices/server.ts) | Pass a token to `apiFetch` and validate the backend response.                                        |
| [Invoice tests](invoices/__tests__/)           | Test validation and backend requests separately.                                                     |
| [Authentication actions](auth/actions.ts)      | Validate password input with [the sign-in schema](auth/schemas.ts) and call the configured provider. |

The [invoice Route Handler](../app/api/invoices/route.ts) checks permissions and calls the server functions directly. The dashboard has no invoice page.

## Add a feature page

Use the [feature guide](../../../docs/03-adding-a-feature.md) for the file order. Follow these [import rules](../../../docs/01-project-structure.md#4-dependency-direction-and-lint-boundaries).

- Start `server.ts` and `queries.ts` with `import "server-only"`. Start `actions.ts` with `"use server"`.
- Read page data through `queries.ts`. Pass data and actions to feature components as props. Keep server imports out of those components.
- Use relative imports within a feature. Import shared modules by their exact `@/` paths. Avoid `index.ts` files that re-export other modules.
- Keep `app/`, other features, and `@/lib/env` out of feature imports. Combine features in the page.
