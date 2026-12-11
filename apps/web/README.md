# Public site

Neutral marketing site for @next-foundry: home, about, English and Vietnamese. Runs at `http://localhost:3001`.

```bash
pnpm --filter web dev        # dev server
pnpm --filter web test       # vitest
pnpm --filter web test:e2e   # Playwright smoke (starts its own dev server)
```

## Where things live

| Need                                         | File                                 |
| -------------------------------------------- | ------------------------------------ |
| Site name, origin, nav links, social links   | `config/site.ts`                     |
| Page metadata, hreflang, Open Graph, JSON-LD | `lib/seo.ts`                         |
| Sitemap and robots                           | `app/sitemap.ts`, `app/robots.ts`    |
| UI text                                      | `messages/<locale>/<namespace>.json` |
| Page sections                                | `sections/`                          |

To add a page, create `app/[locale]/<name>/page.tsx`, add its catalog to `i18n/namespaces.ts`, and add a nav entry to `config/site.ts`. The sitemap picks it up from there.

## Environment

| Variable                    | Default                 | Use                                            |
| --------------------------- | ----------------------- | ---------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`      | `http://localhost:3001` | Origin in canonical URLs, sitemap, and JSON-LD |
| `NEXT_PUBLIC_DASHBOARD_URL` | `http://localhost:3000` | Origin for the sign-in link                    |

Set both to the production origins before you deploy. Replace the placeholder social link in `config/site.ts`.
