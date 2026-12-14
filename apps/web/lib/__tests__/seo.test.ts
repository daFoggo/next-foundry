import { describe, expect, it } from "vitest"

import { BRAND_NAME } from "@workspace/brand/config"

import { NAMESPACES } from "@/i18n/namespaces"

import { jsonLd, organizationJsonLd, pageMetadata } from "../seo"
import { messageKeys } from "./catalogs"

describe("pageMetadata", () => {
  it("sets canonical, hreflang and Open Graph for the page's language", () => {
    const meta = pageMetadata({
      locale: "vi",
      path: "/example",
      title: "T",
      description: "D",
    })
    expect(meta.alternates).toEqual({
      canonical: "/vi/example",
      languages: {
        en: "/example",
        vi: "/vi/example",
        "x-default": "/example",
      },
    })
    expect(meta.openGraph).toMatchObject({
      url: "/vi/example",
      locale: "vi_VN",
      alternateLocale: ["en_US"],
      siteName: BRAND_NAME,
    })
  })
})

describe("JSON-LD", () => {
  it("describes the organisation", () => {
    expect(organizationJsonLd()).toMatchObject({
      "@type": "Organization",
      name: BRAND_NAME,
    })
  })

  it("escapes < so no string can close the script tag", () => {
    expect(jsonLd({ a: "</script>" })).not.toContain("<")
    expect(JSON.parse(jsonLd({ a: "</script>" }))).toEqual({ a: "</script>" })
  })
})

describe("catalogs", () => {
  it.each(NAMESPACES)("%s has the same keys in en and vi", async (ns) => {
    expect(await messageKeys("vi", ns)).toEqual(await messageKeys("en", ns))
  })
})
