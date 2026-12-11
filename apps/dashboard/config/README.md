# Dashboard configuration

| File             | Responsibility                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `auth.ts`        | Register auth providers and call `resolveAuth`. The `AUTH_PROVIDER` setting selects a provider at startup. |
| `routes.ts`      | Define route paths and protected prefixes.                                                                 |
| `navigation.ts`  | Define links and their required permissions.                                                               |
| `permissions.ts` | Map `admin`, `member`, and `viewer` to permissions with `definePermissions`.                               |
| `site.ts`        | Define site identity and metadata.                                                                         |

The invoice feature uses `invoices:read` and `invoices:write`. Navigation filters links. The data access layer enforces permissions.

See [auth providers](../../../docs/auth-providers.md) and [routing and layouts](../../../docs/routing-and-layouts.md).
