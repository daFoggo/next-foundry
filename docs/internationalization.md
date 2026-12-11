---
title: Internationalization
description: Locale routing, UI text and formatting.
---

# Internationalization

Both apps use next-intl. English is the default locale. Vietnamese is available under `/vi`.

## Routing

| App                                    | English    | Vietnamese    |
| -------------------------------------- | ---------- | ------------- |
| Public site at `http://localhost:3001` | `/`        | `/vi`         |
| Dashboard at `http://localhost:3000`   | `/sign-in` | `/vi/sign-in` |

Use `locales: ["en", "vi"]`, `defaultLocale: "en"`, and `localePrefix: "as-needed"`. Set `localeDetection: false` so unprefixed paths use English. Use each app's localized navigation helpers for links, redirects, and locale switches. Use the dashboard origin for links from the public site. See [next-intl routing configuration](https://next-intl.dev/docs/routing/configuration).

Put localized pages under `app/[locale]/`. Validate the locale and provide both locales through `generateStaticParams` when prerendering localized paths. Keep `/auth` callbacks and `/api` handlers outside the locale segment. Preserve the locale when redirecting back to a page from a callback. When the dashboard proxy combines locale routing and session refresh, carry refreshed cookies onto its final response.

## Writing UI text

1. Find the namespace that owns the text. For an invoice label, use `messages/en/invoices.json` and `messages/vi/invoices.json`.
2. Add the same key to both catalogs. Use message parameters for values and plural rules.
3. Read text with `useTranslations` in synchronous components or `getTranslations` in asynchronous server code.
4. Pass the messages needed by a client subtree to `NextIntlClientProvider`. Keep server-only strings on the server. See [next-intl request configuration](https://next-intl.dev/docs/usage/configuration).

Format `issuedAt` with the active locale and a consistent time zone. Format invoice amounts from `amountCents` and the invoice's `currency`. Use the same locale and time zone for server render and hydration. Check both URL forms and both catalogs after a change.

## Docs site

`apps/docs` follows the same rules with three differences.

- English has no prefix and `/en/*` redirects to `/`; Vietnamese lives under `/vi`. The two languages are separate route trees, `app/(en)` and `app/vi`, with no proxy.
- A page without a `.vi.mdx` twin shows the English page. The files in `docs/` are English only.
- Each tree sets its own locale in its layout, so pages stay static.

To add a language to the docs site, follow [add a locale](add-a-locale.md).
