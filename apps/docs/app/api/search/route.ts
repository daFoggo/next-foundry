import { createI18nSearchAPI } from "fumadocs-core/search/server"

import { routing } from "@/i18n/routing"
import { contentSource, standardsSource } from "@/lib/source"

// One index entry per page and language; the client passes `?locale=` to read the active one.
export const { GET } = createI18nSearchAPI("advanced", {
  i18n: {
    languages: [...routing.locales],
    defaultLanguage: routing.defaultLocale,
  },
  indexes: async () => {
    const perLocale = await Promise.all(
      routing.locales.map((locale) =>
        Promise.all(
          [
            ...contentSource.getPages(locale),
            ...standardsSource.getPages(locale),
          ].map(async (page) => ({
            locale,
            id: `${locale}:${page.url}`,
            title: page.data.title ?? page.url,
            description: page.data.description,
            url: page.url,
            structuredData: await page.data.structuredData(),
          }))
        )
      )
    )
    return perLocale.flat()
  },
})
