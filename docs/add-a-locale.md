---
title: Add a locale
description: Add a language to the docs site, with UI messages and translated pages.
group: guides
---

# Add a locale

The docs site uses next-intl for UI text and Fumadocs for page content. Both read the locale from the `[locale]` URL segment. This guide adds the language `fr`. For the dashboard and the public site, see [internationalization](internationalization.md).

## Steps

1. Add `"fr"` to `locales` in `apps/docs/i18n/routing.ts`. The Fumadocs loader in `lib/source.ts` reads the same list.
2. Copy `apps/docs/messages/en.json` to `messages/fr.json`. Translate the values and keep every key.
3. Add the language name to `labels` in `components/language-switch.tsx`. Write it in its own language.
4. Translate a page by adding a twin file with the locale before the extension: `content/get-started/index.fr.mdx` next to `index.mdx`. Add `meta.fr.json` to translate a folder title.
5. Leave a page untranslated to show the English version under `/fr`. A page needs no `.fr.mdx` file to exist.

The files in `docs/` stay English-only. They show in every language.

## Check

```bash
pnpm check
```

Open `/fr` and a page you did not translate. Switch language from the sidebar footer, and search for a word of the new language.
