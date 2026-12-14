# Preview Keycloak login pages

This app renders Keycloakify's default pages with mock data. It does not sign you in to the dashboard.

Run the preview from the repository root.

```sh
pnpm turbo run dev --filter=keycloak-theme
```

Open the [English login page](http://localhost:3002), [Vietnamese login page](http://localhost:3002/?lang=vi), or [registration page](http://localhost:3002/?page=register.ftl). Combine the options to preview [registration in Vietnamese](http://localhost:3002/?page=register.ftl&lang=vi).

[Mock data](src/login/mock.ts) defaults to `login.ftl` for unknown pages and English for any language except `vi`. [KcPage](src/login/KcPage.tsx) selects the template and styles.

To install the theme in a local realm, follow [Login theme](../../docs/13-deployment.md#login-theme).
