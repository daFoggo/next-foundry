import type { Metadata } from "next"

import { routing } from "@/i18n/routing"
import { siteUrl } from "@/lib/site"

/** hreflang alternates for one page; `path` has no locale prefix (`/docs/components`, or `` for home). */
export function alternates(locale: string, path = ""): Metadata {
  const url = (code: string) => `${siteUrl}/${code}${path}`
  return {
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: url(locale),
      languages: {
        ...Object.fromEntries(routing.locales.map((code) => [code, url(code)])),
        "x-default": url(routing.defaultLocale),
      },
    },
  }
}
