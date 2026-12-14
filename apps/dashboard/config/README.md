# Dashboard configuration

Choose the file that controls the behavior you want to change.

| File                             | Behavior                                                                                                                   |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [auth.ts](auth.ts)               | `resolveAuth` selects a registered provider using `AUTH_PROVIDER`. `AUTH_OPTIONS` names the dashboard session cookie.      |
| [routes.ts](routes.ts)           | `isProtectedPath` matches the home page. `AUTH_PAGES` lists pages that redirect signed-in users to the home page.          |
| [permissions.ts](permissions.ts) | `definePermissions` grants invoice reads to `viewer`, `member`, and `admin`. Only `member` and `admin` can write invoices. |

The [proxy](../proxy.ts) removes the locale prefix before it checks a path. Keep paths here free of locale prefixes.

> A redirect only controls page navigation. Use the [data access layer](../lib/dal.ts) to check permissions before each protected read or write.

See [authentication providers](../../../docs/08-auth-providers.md) and [routing and layouts](../../../docs/04-routing-and-layouts.md).
