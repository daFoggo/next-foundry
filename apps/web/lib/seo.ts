import type { Metadata } from "next"

import { site } from "@/config/site"
import { getPathname } from "@/i18n/navigation"
import { routing, type Locale } from "@/i18n/routing"

const OG_LOCALE = { en: "en_US", vi: "vi_VN" } as const satisfies Record<
  Locale,
  string
>

/** A page's path in one language (`/about` or `/vi/about`); `/` is the home page. */
export const localized = (path: string, locale: Locale) =>
  getPathname({ href: path, locale })

/** Every language of one page, plus x-default (the default language). */
export function hreflangPaths(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(routing.locales.map((l) => [l, localized(path, l)])),
    "x-default": localized(path, routing.defaultLocale),
  }
}

/** Title, description, canonical, hreflang and Open Graph for one page. Relative URLs resolve against `metadataBase`. */
export function pageMetadata(input: {
  locale: Locale
  path: string
  title: string
  description: string
}): Metadata {
  const { locale, path, title, description } = input
  return {
    title,
    description,
    alternates: {
      canonical: localized(path, locale),
      languages: hreflangPaths(path),
    },
    openGraph: {
      title,
      description,
      url: localized(path, locale),
      siteName: site.name,
      type: "website",
      locale: OG_LOCALE[locale],
      alternateLocale: routing.locales
        .filter((l) => l !== locale)
        .map((l) => OG_LOCALE[l]),
    },
    twitter: { card: "summary", title, description },
  }
}

/** The organisation as schema.org JSON-LD. */
export const organizationJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: site.url,
  description: site.description,
  sameAs: site.social.map((s) => s.href),
})

/** JSON for a `<script type="application/ld+json">`: `<` is escaped, so no string in it can close the tag. */
export const jsonLd = (data: unknown) =>
  JSON.stringify(data).replaceAll("<", "\\u003c")
