# Public site

Start the site from the workspace root after you install the dependencies.

```sh
pnpm turbo run dev --filter=web
```

Open the [English homepage](http://localhost:3000/) or the [Vietnamese homepage](http://localhost:3000/vi). The language switch changes the page language. The dashboard link keeps that language.

The command starts only the site. Start the dashboard and the Keycloak theme preview separately to test those links.

## Set the public URLs

Set the variables that [site.ts](config/site.ts) reads before you build the site.

| Variable                    | Development default     | Purpose                                                                    |
| --------------------------- | ----------------------- | -------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`      | `http://localhost:3000` | The site uses this origin for canonical links and the sitemap.             |
| `NEXT_PUBLIC_DASHBOARD_URL` | `http://localhost:3001` | The dashboard link uses this origin.                                       |
| `NEXT_PUBLIC_THEME_URL`     | `http://localhost:3002` | The preview link opens this address with the current language in `?lang=`. |

Set both origins for deployment. Leave `NEXT_PUBLIC_THEME_URL` unset to hide the preview link in production.

See [internationalization](../../docs/06-internationalization.md) to change the homepage text or add a language.
