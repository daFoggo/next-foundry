import type { MetadataRoute } from "next"

import { site } from "@/config/site"
import { routing } from "@/i18n/routing"
import { hreflangPaths, localized } from "@/lib/seo"

/** Every nav page in every language, each with its hreflang twins. */
export default function sitemap(): MetadataRoute.Sitemap {
  return site.nav.flatMap(({ href }) =>
    routing.locales.map((locale) => ({
      url: `${site.url}${localized(href, locale)}`,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(hreflangPaths(href)).map(([lang, path]) => [
            lang,
            `${site.url}${path}`,
          ])
        ),
      },
    }))
  )
}
