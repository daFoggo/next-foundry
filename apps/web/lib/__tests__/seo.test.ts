import { describe, expect, it } from "vitest"

import { NAMESPACES } from "@/i18n/namespaces"

import {
  hreflangPaths,
  jsonLd,
  localized,
  organizationJsonLd,
  pageMetadata,
} from "../seo"
import { messageKeys } from "./catalogs"

describe("localized paths", () => {
  it("leaves English unprefixed and prefixes Vietnamese", () => {
    expect(localized("/", "en")).toBe("/")
    expect(localized("/about", "en")).toBe("/about")
    expect(localized("/", "vi")).toBe("/vi")
    expect(localized("/about", "vi")).toBe("/vi/about")
  })
})

describe("pageMetadata", () => {
  it("sets canonical, hreflang and Open Graph for the page's language", () => {
    const meta = pageMetadata({
      locale: "vi",
      path: "/about",
      title: "T",
      description: "D",
    })
    expect(meta.alternates).toEqual({
      canonical: "/vi/about",
      languages: {
        en: "/about",
        vi: "/vi/about",
        "x-default": "/about",
      },
    })
    expect(meta.openGraph).toMatchObject({
      url: "/vi/about",
      locale: "vi_VN",
      alternateLocale: ["en_US"],
      siteName: "@next-foundry",
    })
  })

  it("lists every language once in hreflang", () => {
    expect(Object.keys(hreflangPaths("/"))).toEqual(["en", "vi", "x-default"])
  })
})

describe("JSON-LD", () => {
  it("describes the organisation", () => {
    expect(organizationJsonLd()).toMatchObject({
      "@type": "Organization",
      name: "@next-foundry",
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
