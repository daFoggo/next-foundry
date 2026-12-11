import type { Metadata } from "next"

import { i18n } from "@/lib/i18n"
import { siteUrl } from "@/lib/site"

const prefix = new RegExp(`^/(${i18n.languages.join("|")})(?=/|$)`)

/** hreflang alternates for one page; `url` is the page URL as the loader gives it. */
export function alternates(url: string): Metadata {
  const path = url.replace(prefix, "").replace(/^\/$/, "")
  const of = (code: string) =>
    `${siteUrl}${code === i18n.defaultLanguage ? "" : `/${code}`}${path}`
  return {
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: of(prefix.exec(url)?.[1] ?? i18n.defaultLanguage),
      languages: {
        ...Object.fromEntries(i18n.languages.map((code) => [code, of(code)])),
        "x-default": of(i18n.defaultLanguage),
      },
    },
  }
}
