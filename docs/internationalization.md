---
title: Internationalization
description: Locale routing, UI text and formatting.
---

# Internationalization

Both apps use next-intl 4 on Next.js root params, so localized pages stay prerenderable under `cacheComponents`. English is the default locale and has no URL prefix. Vietnamese lives under `/vi`.

## 1. Routing

| App                                    | English    | Vietnamese    |
| -------------------------------------- | ---------- | ------------- |
| Public site at `http://localhost:3001` | `/about`   | `/vi/about`   |
| Dashboard at `http://localhost:3000`   | `/sign-in` | `/vi/sign-in` |

Each app has its own `i18n/routing.ts`. Keep the two files identical.

```ts
// apps/dashboard/i18n/routing.ts
export const routing = defineRouting({
  locales: ["en", "vi"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
})
```

- `localePrefix: "as-needed"` leaves the default locale unprefixed. A request for `/en/sign-in` redirects to `/sign-in`.
- `localeDetection: false` makes the URL alone choose the language. The proxy does not read `Accept-Language` or a cookie.
- `routing` is the single list of locales. Loops, types, and the sitemap read it. Do not repeat the literals.

### 1.1 The root layout

Localized pages live under `app/[locale]/`. The root layout is `app/[locale]/layout.tsx`. It lists both locales in `generateStaticParams`, rejects an unknown locale with `notFound()`, and sets `<html lang>`.

```tsx
// apps/dashboard/app/[locale]/layout.tsx
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  return (
    <html lang={locale} suppressHydrationWarning /* ... */>
      <body className="antialiased">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
```

Do not read a cookie or a header to find the language in this layout. Request-time APIs there would make every segment below it dynamic. A prerendered page needs its language from the URL.

### 1.2 Finding the locale in server code

`i18n/request.ts` tells next-intl which locale and which messages a request uses. It takes the locale from root params with `locale()` from `next/root-params`, which keeps pages static. Server Actions and Route Handlers have no `[locale]` segment, so `locale()` throws there. The code then falls back to `requestLocale`, which next-intl fills from a header that the proxy sets.

```ts
// apps/dashboard/i18n/request.ts
let requested: string | undefined
try {
  requested = await rootParams.locale()
} catch {
  requested = await requestLocale
}
if (requested !== undefined && !hasLocale(routing.locales, requested))
  notFound()
locale = requested ?? routing.defaultLocale
```

`locale()` throws synchronously, not as a rejected promise, so the code uses `try` and `catch` instead of `.catch()`. The same file loads one JSON file per namespace for that locale and sets `timeZone` (section 6).

### 1.3 The proxy

Both apps run next-intl's middleware from `proxy.ts`. It rewrites an unprefixed path such as `/invoices` to `/en/invoices` internally. The matcher skips `/_next/static`, `/_next/image`, `/__nextjs_font`, and any path with a dot, so assets and metadata files are never rewritten.

The public site exports the middleware directly.

```ts
// apps/web/proxy.ts
export default createIntlMiddleware(routing)
```

The dashboard has more to do in the same file. `proxy()` in `apps/dashboard/proxy.ts` runs in this order:

1. `updateSession` refreshes the session tokens from `@workspace/auth/proxy`.
2. A path under `/auth/` or `/api/` returns right away, because those handlers are not localized.
3. The proxy strips the locale prefix and checks the bare path. A protected path without a session redirects to sign-in. A signed-in user on a sign-in page redirects to the home page. Both redirects keep the prefix the visitor used.
4. Otherwise `handleI18nRouting(request)` produces the rewrite, and `withSession` copies the session's refreshed cookies and cache headers onto that response.

Step 4 matters because the intl response is a new `NextResponse`. Cookies set on the session response are lost unless the proxy copies them. See [authentication](authentication.md) for the session refresh.

### 1.4 Route Handlers outside `[locale]`

`app/auth/callback`, `app/auth/expired`, and `app/api/*` sit outside the locale segment and are not localized. Their redirects still need the visitor's language. `i18n/cookie-locale.ts` provides `handlerLocale`, which reads a `?locale=` the redirect carried and falls back to the `NEXT_LOCALE` cookie.

```ts
// apps/dashboard/app/auth/expired/route.ts
const target = new URL(
  getPathname({
    href: SIGN_IN_PATH,
    locale: await handlerLocale(request.nextUrl.searchParams),
  }),
  publicEnv.NEXT_PUBLIC_APP_URL
)
```

`sessionExpiredPath()` in `lib/dal.ts` adds `?locale=` when it redirects to `/auth/expired`. `signInWithRedirectAction` writes the `NEXT_LOCALE` cookie before the browser leaves for the identity provider, so the callback can return the visitor to the same language.

### 1.5 Unknown paths

`app/[locale]/[...rest]/page.tsx` in both apps calls `notFound()`. An unmatched URL then renders `app/[locale]/not-found.tsx` inside the localized layout instead of the framework's default page.

## 2. Writing UI text

Never hardcode user-visible text. Lint rejects JSX text and the `aria-label`, `placeholder`, `title`, `alt`, `label`, and `description` attributes when they hold a literal with three or more letters.

1. Find the namespace that owns the text. For an invoice label, use `messages/en/invoices.json` and `messages/vi/invoices.json`.
2. Add the same key to both catalogs. Use message parameters for values and plural rules.
3. Read text with `useTranslations("<namespace>")` in a synchronous component, server or client. Use `await getTranslations("<namespace>")` in an async component, in `generateMetadata`, and in a Server Action.

```tsx
// apps/dashboard/features/invoices/components/invoice-status-badge.tsx
export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const t = useTranslations("invoices.status")
  return <Badge variant={VARIANTS[status]}>{t(status)}</Badge>
}
```

```tsx
// apps/dashboard/app/[locale]/(dashboard)/invoices/page.tsx
const t = await getTranslations("invoices")
// ...
<h1 className="text-xl font-medium">{t("title")}</h1>
```

A catalog nests keys, and a dot in the namespace argument selects a subtree. `useTranslations("invoices.status")` returns the function for `invoices.status.*`.

### 2.1 Catalogs and namespaces

| App       | Namespaces                                       |
| --------- | ------------------------------------------------ |
| Dashboard | `common`, `auth`, `layout`, `errors`, `invoices` |
| Site      | `common`, `layout`, `home`, `about`, `errors`    |

Each namespace is one file per locale, `messages/<locale>/<namespace>.json`. Register a new namespace in three places:

1. Create `messages/en/<namespace>.json` and `messages/vi/<namespace>.json`.
2. Add the name to `NAMESPACES` in `i18n/namespaces.ts`. `i18n/request.ts` loads every entry for every request.
3. Add the type of the English file to `i18n/global.d.ts`.

```ts
// apps/dashboard/i18n/global.d.ts
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number]
    Messages: {
      common: typeof common
      auth: typeof auth
      layout: typeof layout
      errors: typeof errors
      invoices: typeof invoices
    }
  }
}
```

The English catalogs define the type of every key. A missing key or a misspelled namespace fails `pnpm typecheck`. Nothing in the dashboard compares `vi` against `en`, so a key that exists only in English type-checks and renders as the key path in Vietnamese. The site tests this in `lib/__tests__/seo.test.ts`: each namespace must have the same dotted key paths in both languages, using the `messageKeys` helper in `lib/__tests__/catalogs.ts`. Copy that test into the dashboard when its catalogs grow.

### 2.2 Messages in Client Components

`NextIntlClientProvider` in a Server Component inherits the locale, the formats, the time zone, and the messages of the request. The dashboard layout renders it with no props, so every client subtree can read every namespace. This serializes the whole catalog into the page.

The site sends less. Its layout passes only `common`, because the one Client Component, `LocaleSwitch`, reads that namespace. Page copy stays on the server.

```tsx
// apps/web/app/[locale]/layout.tsx
// Client components read only the common namespace; page copy stays on the server.
const { common } = await getMessages()
// ...
<NextIntlClientProvider messages={{ common }}>
```

When you add a Client Component to the site that calls `useTranslations("<namespace>")`, add that namespace to the `messages` prop. A namespace that the provider does not hold passes the type check, then logs a missing-message error and renders the key path in that component.

### 2.3 Links and navigation

Import `Link`, `redirect`, `usePathname`, `useRouter`, and `getPathname` from `@/i18n/navigation`, not from `next/link` or `next/navigation`. The next-intl versions add the locale prefix. The native ones drop `/vi`. Lint enforces this with `no-restricted-imports`.

```ts
// apps/dashboard/i18n/navigation.ts
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing)
```

`notFound` and `forbidden` stay in `next/navigation`. A redirect to an external URL, such as the identity provider, also uses `next/navigation`, with an `oxlint-disable-next-line` comment that names the reason, as `features/auth/actions.ts` does.

`redirect` from `@/i18n/navigation` takes the locale as an argument, because a Server Action has no locale segment to infer it from.

```ts
// apps/dashboard/features/invoices/actions.ts
return redirect({ href: INVOICES_PATH, locale: await getLocale() })
```

A `Link` accepts a path string or `{ pathname, query }`, as `InvoiceFilter` does for `?status=`.

### 2.4 The language switch

`LocaleSwitch` renders one link per locale. Each link points at the current path with `locale={locale}` and marks the active language with `aria-current`. The dashboard renders it in the dashboard layout, and the site renders it in `SiteNav`.

```tsx
// apps/dashboard/components/layout/locale-switch.tsx
<Link
  key={locale}
  href={pathname}
  locale={locale}
  aria-current={locale === active ? "true" : undefined}
  className="underline"
>
  {t(locale)}
</Link>
```

The label of each language lives in `common.language`, so each language is named in its own words: `English` and `Tiếng Việt`.

## 3. Links between the apps

The site and the dashboard are separate origins. A link from the site to the dashboard keeps the visitor's language through `dashboardHref(path, locale)` in `apps/web/config/site.ts`. It builds the localized path with `getPathname` and resolves it against `site.dashboardUrl`.

```ts
// apps/web/config/site.ts
export function dashboardHref(path: string, locale: Locale): string {
  return new URL(
    getPathname({ href: path, locale }),
    site.dashboardUrl
  ).toString()
}
```

`SiteNav` uses it for the sign-in link, so `/vi/about` links to `http://localhost:3000/vi/sign-in`. The origin comes from `NEXT_PUBLIC_DASHBOARD_URL`.

## 4. SEO on the public site

`apps/web/lib/seo.ts` builds the language metadata for each page. `localized(path, locale)` returns `/about` or `/vi/about`. `hreflangPaths(path)` returns every language of one page plus `x-default`, which points at the default language. `pageMetadata` combines them into the canonical URL, the `alternates.languages` map, and the Open Graph locale.

```ts
// apps/web/lib/seo.ts
alternates: {
  canonical: localized(path, locale),
  languages: hreflangPaths(path),
},
```

`app/sitemap.ts` lists every navigation page in every language, each with its hreflang twins. Add a page to `site.nav` in `config/site.ts` and it appears in the nav, the sitemap, and the alternates.

## 5. Adding a language to the apps

Adding a locale to the dashboard and the site is a code change in both apps:

1. Add the code to `locales` in both `i18n/routing.ts` files.
2. Create `messages/<locale>/` in each app with every namespace in `NAMESPACES`.
3. Add the label to `common.language` in every locale of both apps, and add the Open Graph locale to `OG_LOCALE` in `apps/web/lib/seo.ts`. `OG_LOCALE` is typed against `Locale`, so the build fails until you do.
4. Check that the font loads the glyphs of the new language. See [performance](performance-optimization.md#62-nextfont-zero-cls-typography).
5. Open `/<locale>` and `/<locale>/sign-in`, and run the site's catalog test.

The docs site has its own steps. See [add a locale](add-a-locale.md).

## 6. Numbers and dates

Format numbers, currency, and dates with the active locale. Take it from `useLocale()` in a component or `getLocale()` in server code. Never write a literal such as `"en-US"` and never rely on the browser default, because the browser default differs from the server's and causes a hydration mismatch. Lint rejects `new Intl.*("literal")` and `toLocaleString("literal")`.

`apps/dashboard/i18n/format.ts` holds the two formatters that the invoice table uses.

```ts
// apps/dashboard/i18n/format.ts
export function formatMoney(
  locale: string,
  amountCents: number,
  currency: string
): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(
    amountCents / 100
  )
}

export function formatDate(locale: string, iso: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(iso))
}
```

```tsx
// apps/dashboard/features/invoices/components/invoice-table.tsx
const locale = useLocale()
// ...
{
  formatMoney(locale, invoice.amountCents, invoice.currency)
}
{
  formatDate(locale, invoice.issuedAt)
}
```

- Money is whole cents in the data and a decimal only at the edge. `formatMoney` divides by 100 once, for display. The currency comes from the invoice, not from the locale, so a euro invoice shows euros to a Vietnamese reader. A `VND` amount in Vietnamese reads `1.000.000 ₫`.
- `formatDate` pins `timeZone: "UTC"`. `i18n/request.ts` sets next-intl's `timeZone` to `"UTC"` for the same reason: the server render and the hydration must produce the same string. A visitor's own time zone can appear only after hydration, as [performance](performance-optimization.md#4-preventing-flash-before-hydration) describes.
- Use next-intl's `useFormatter` or `getFormatter` for values that live in message parameters, such as plurals and ICU number formats. They inherit the locale and the time zone from the request configuration.

`i18n/__tests__/format.test.ts` checks that `formatMoney("en", 123_456, "USD")` returns `$1,234.56`, that the Vietnamese `VND` output contains `₫`, and that a timestamp at `23:30Z` on 31 December still formats as `Dec 31, 2026`. That test is the model for a new formatter.

## 7. Docs site

`apps/docs` follows the same rules with three differences.

- English has no prefix and `/en/*` redirects to `/`. Vietnamese lives under `/vi`. The two languages are separate route trees, `app/(en)` and `app/vi`, with no proxy.
- A page without a `.vi.mdx` twin shows the English page. The files in `docs/` are English only.
- Each tree sets its own locale in its layout, so pages stay static.

To add a language to the docs site, follow [add a locale](add-a-locale.md).

## 8. Checklist

- [ ] The text is in `messages/en/` and `messages/vi/`, under the namespace that owns it.
- [ ] A new namespace is in `NAMESPACES` and in `i18n/global.d.ts`.
- [ ] Links, redirects, and `useRouter` come from `@/i18n/navigation`.
- [ ] Numbers and dates take the locale from `useLocale()` or `getLocale()`, and dates have a fixed time zone.
- [ ] A Client Component's namespace reaches its provider.
- [ ] Both URL forms work: `/path` and `/vi/path`.
- [ ] `pnpm check` passes, and the page renders in both languages in a running app.
