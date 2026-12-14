---
title: Internationalization
description: Translate pages, keep the language across redirects, and format money and dates.
---

# Internationalization

The dashboard and public site use next-intl. The page URL selects the language. To edit a label, start with [writing interface text](#2-writing-ui-text). To support another language, follow [adding a language](#5-adding-a-language-to-the-apps).

## 1. Routing

Use these local addresses to compare the same page in both languages.

| Page                          | English                                  | Vietnamese                                                  |
| ----------------------------- | ---------------------------------------- | ----------------------------------------------------------- |
| Public homepage               | [Home](http://localhost:3000/)           | [Home in Vietnamese](http://localhost:3000/vi)              |
| Dashboard sign-in placeholder | [Sign in](http://localhost:3001/sign-in) | [Vietnamese sign-in page](http://localhost:3001/vi/sign-in) |

English has no prefix. Vietnamese uses `/vi`. Keep the settings in [dashboard routing](../apps/dashboard/i18n/routing.ts) and [site routing](../apps/web/i18n/routing.ts) in sync.

```ts
export const routing = defineRouting({
  locales: ["en", "vi"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
})
```

The `as-needed` setting removes the English prefix. With locale detection off, neither browser preferences nor a cookie overrides the page language.

### 1.1 The root layout

Each `app/[locale]/layout.tsx` lists `routing.locales` in `generateStaticParams` so Next.js can prerender the known languages. The layout validates the locale with `hasLocale`, calls `notFound()` for an unsupported value, and sets `<html lang>`.

Keep the language in the route. Reading cookies or headers in this layout would require request data for every page.

### 1.2 Finding the locale in server code

Use `await getLocale()` from `next-intl/server`. Each app's `i18n/request.ts` resolves the language for next-intl.

1. Use an explicit locale if the caller supplies one.
2. Otherwise read `rootParams.locale()` from `next/root-params`. When root parameters are unavailable, the call can throw synchronously. The `catch` block then reads `requestLocale`.
3. Reject an unsupported value with `notFound()`. If the request supplies no locale, use `routing.defaultLocale`.
4. Load the registered message files for that language and set the time zone to UTC.

### 1.3 The proxy

The [public site proxy](../apps/web/proxy.ts) delegates page routing to next-intl. For example, the internal route for `/` is `/en`.

The [dashboard proxy](../apps/dashboard/proxy.ts) handles session refresh and page redirects first. For example, a signed-out visit to `/vi` redirects to `/vi/sign-in`. The `withSession` helper copies refreshed cookies, cache headers, and timing information onto the next-intl response.

### 1.4 Route Handlers outside `[locale]`

Dashboard paths under `/auth/` and `/api/` skip locale routing. The [handlerLocale helper](../apps/dashboard/i18n/cookie-locale.ts) checks a supplied `locale` query parameter, then the `NEXT_LOCALE` cookie. If neither value is valid, it returns the default locale.

The expiry handler passes its query parameters to `handlerLocale`. The data access layer adds `?locale=` to the expiry redirect. The authentication callback calls `handlerLocale()` without parameters. It uses the cookie that `signInWithRedirectAction` sets before the browser leaves for the identity provider.

### 1.5 Unknown paths

Both apps call `notFound()` in `app/[locale]/[...rest]/page.tsx`. Open `/vi/missing` to check the Vietnamese message in `not-found.tsx`.

## 2. Writing UI text

Store visible text and accessible labels in message files. For example, the dashboard home page reads `common.dashboard`.

1. Edit `dashboard` in `apps/dashboard/messages/en/common.json` and `apps/dashboard/messages/vi/common.json`. Keep the key and any message parameters identical.
2. In a synchronous component, call `useTranslations` from `next-intl` with the namespace. A namespace groups related messages in one file.
3. In an async component, Server Action, or metadata function, use `await getTranslations` from `next-intl/server`.

The dashboard heading uses this pattern.

```tsx
import { useTranslations } from "next-intl"

export function Heading() {
  const t = useTranslations("common")
  return <h1>{t("dashboard")}</h1>
}
```

For nested keys, pass the group name to the hook. On the public site, `useTranslations("common.language")` lets the language switch read `t("vi")`.

### 2.1 Catalogs and namespaces

Check the app's registered namespaces before you create a new one.

| App         | Namespaces                 | Test for matching keys                                            |
| ----------- | -------------------------- | ----------------------------------------------------------------- |
| Dashboard   | `common`, `errors`         | [Catalog test](../apps/dashboard/i18n/__tests__/catalogs.test.ts) |
| Public site | `common`, `home`, `errors` | [Site tests](../apps/web/lib/__tests__/seo.test.ts)               |

Both tests compare English and Vietnamese keys. TypeScript checks references against the English files. To register a new namespace, update the app that owns the text.

1. Create `messages/<locale>/<namespace>.json` for each supported language.
2. Add the namespace to `NAMESPACES` in `i18n/namespaces.ts` so `i18n/request.ts` loads the files.
3. Import the English file as a type in `i18n/global.d.ts`. Add its type to `AppConfig.Messages`.

### 2.2 Messages in Client Components

The dashboard's `NextIntlClientProvider` inherits every namespace. The public site's layout sends only `common` to Client Components.

If a site Client Component needs another namespace, include it in the provider's `messages` prop. For example, to make `home` available on the client, use this pattern in the site layout.

```tsx
const { common, home } = await getMessages()
return (
  <NextIntlClientProvider messages={{ common, home }}>
    {children}
  </NextIntlClientProvider>
)
```

A key can pass the type check and still appear as a key path in the browser if the provider lacks the namespace.

### 2.3 Links and navigation

Import `Link`, `redirect`, `usePathname`, `useRouter`, and `getPathname` from `@/i18n/navigation` for localized pages. A `Link` accepts a path or an object with `pathname` and `query`. For a server redirect, pass the locale explicitly.

```ts
return redirect({ href: HOME_PATH, locale: await getLocale() })
```

Keep `notFound` and `forbidden` in `next/navigation`. For redirects to the identity provider, follow the documented lint exception in [authentication actions](../apps/dashboard/features/auth/actions.ts).

### 2.4 The language switch

The [public language switch](../apps/web/components/locale-switch.tsx) links to the current pathname in each locale. It displays the locale code, uses `common.language` for accessible names, and marks the active language with `aria-current`.

## 3. Links between the apps

Use `dashboardHref("/", locale)` from [site configuration](../apps/web/config/site.ts) to build a link to the dashboard. It resolves the localized path against `NEXT_PUBLIC_DASHBOARD_URL`. On the local Vietnamese homepage, the link points to `http://localhost:3001/vi`.

## 4. SEO on the public site

The [metadata helpers](../apps/web/lib/seo.ts) provide localized links for search engine optimization (SEO). `localized` builds the page path. `hreflangPaths` lists the languages and points `x-default` to English.

`pageMetadata` combines those values with the Open Graph locale. The root layout sets `metadataBase` to `site.url` so relative paths resolve to absolute URLs. The [sitemap](../apps/web/app/sitemap.ts) lists both homepage URLs and their language alternatives.

## 5. Adding a language to the apps

Update both apps together so links between them preserve the language.

1. Add the locale code to both `i18n/routing.ts` files.
2. Create `messages/<locale>/` in each app and translate every namespace in that app's `NAMESPACES`.
3. In the public site only, add a label under `common.language` in every language. Add the Open Graph locale to `OG_LOCALE` in `lib/seo.ts`.
4. Extend both catalog tests to compare the new language with English. Update the site's expected language alternatives and Open Graph values.
5. Open `/<locale>` on the site and `/<locale>/sign-in` on the signed-out dashboard. Check labels, font coverage, and the dashboard link.

## 6. Numbers and dates

Get the active locale with `useLocale()` in a synchronous component or `await getLocale()` on the server. Pass it to the [dashboard formatters](../apps/dashboard/i18n/format.ts).

```ts
const locale = await getLocale()
const amount = formatMoney(locale, invoice.amountCents, invoice.currency)
const date = formatDate(locale, invoice.issuedAt)
```

`formatMoney` divides whole cents by 100 once for display. The invoice supplies the currency. For example, `123456` cents in US dollars displays as `$1,234.56` in English.

`formatDate` uses Coordinated Universal Time (UTC), as both apps do in `i18n/request.ts`. A fixed time zone keeps the server and browser on the same calendar date during hydration. Use `useFormatter` or `getFormatter` for next-intl formatting. Follow the [formatter tests](../apps/dashboard/i18n/__tests__/format.test.ts) for currency and date examples.

## 7. Checklist

Check the change in both languages before you submit it.

- [ ] Every language has the same keys and parameters.
- [ ] Each new namespace appears in `NAMESPACES`, `AppConfig.Messages`, and any client provider that needs it.
- [ ] Links and redirects preserve the language.
- [ ] Dates and amounts use the active locale.
- [ ] The browser displays translated text and accessible names.

Run the checks from the workspace root.

```sh
pnpm check
pnpm build
```
