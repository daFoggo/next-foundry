import type { MetadataRoute } from "next"

import { site } from "@/config/site"
import { routing } from "@/i18n/routing"
import { hreflangPaths, localized } from "@/lib/seo"

export default function sitemap(): MetadataRoute.Sitemap {
  return routing.locales.map((locale) => ({
    url: `${site.url}${localized("/", locale)}`,
    alternates: {
      languages: Object.fromEntries(
        Object.entries(hreflangPaths("/")).map(([lang, path]) => [
          lang,
          `${site.url}${path}`,
        ])
      ),
    },
  }))
}
