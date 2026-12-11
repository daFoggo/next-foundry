---
title: Add a locale
description: Add a language to the docs site, with UI messages and translated pages.
---

# Add a locale

The docs site uses Fumadocs i18n. English has no URL prefix. Every other language has its own route folder under `apps/docs/app/`, such as `app/vi`. This guide adds the language `fr`. For the dashboard and the public site, see [internationalization](internationalization.md).

## Steps

1. Add `"fr"` to `languages` in `apps/docs/lib/i18n.ts`. The loader in `lib/source.ts`, the search route and the redirects read the same list.
2. Add an `fr` entry to `lib/i18n-ui.ts` with `displayName` and the translated strings of the Fumadocs UI. A missing key shows in English.
3. Copy `app/vi` to `app/fr`. Replace `"vi"` with `"fr"` in its `layout.tsx` and `[[...slug]]/page.tsx`.
4. Add the labels of `components/component-preview.tsx` for `fr`.
5. Translate a page by adding a twin file with the locale before the extension: `content/get-started/index.fr.mdx` next to `index.mdx`. Add `meta.fr.json` to translate a folder title.
6. Leave a page untranslated to show the English version under `/fr`. A page needs no `.fr.mdx` file to exist.

The files in `docs/` stay English-only. They show in every language.

## Check

```bash
pnpm check
```

Open `/fr` and a page you did not translate. Switch language from the sidebar footer, and search for a word of the new language.
