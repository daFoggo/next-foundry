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

The `auth` feature holds the sign-in form and the sign-in and sign-out Server Actions. Use relative imports within the feature and `@/` across app layers. Keep other features and `app/` out of feature imports. Import exact modules. Keep backend access and queries out of feature components.

See [adding a feature](../../../docs/adding-a-feature.md) and [project structure](../../../docs/project-structure.md).
