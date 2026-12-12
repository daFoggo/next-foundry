# Dashboard features

Use one folder per feature. The invoice feature owns its data, validation, actions, and UI. The route composes it from `app/`.

| Path in `features/invoices/` | Responsibility                                                             |
| ---------------------------- | -------------------------------------------------------------------------- |
| `schemas.ts`                 | Zod schemas and types for invoice data and inputs.                         |
| `server.ts`                  | Server-only backend access through `lib/http.ts`.                          |
| `queries.ts`                 | Server-only reads with permission checks and request-scoped deduplication. |
| `actions.ts`                 | Server Actions that authorize, validate, write, and refresh.               |
| `components/`                | UI that receives data and actions through props.                           |
| `__tests__/`                 | Tests for the feature.                                                     |

Create only the files a feature needs. The `auth` feature has `schemas.ts`, `actions.ts`, and a sign-in form, with no `server.ts` or `queries.ts`, because the auth provider does the I/O.

Lint enforces these rules (`oxlint.config.ts`):

- `server.ts` and `queries.ts` start with `import "server-only"`. `actions.ts` starts with `"use server"`.
- A feature does not import `app/`, another feature, or `@/lib/env`. Use relative imports inside a feature and `@/` across app layers.
- A feature component does not import `server.ts`, `queries.ts`, `@/lib/dal`, `@/lib/http`, or `@/lib/auth`. A page reads through `queries.ts` and never imports `server.ts`.
- There are no barrel `index.ts` files. Import the exact module.

See [adding a feature](../../../docs/adding-a-feature.md) for the file order and [project structure](../../../docs/project-structure.md#4-dependency-direction-and-lint-boundaries) for the layer rules.
