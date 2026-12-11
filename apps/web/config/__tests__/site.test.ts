import { describe, expect, it } from "vitest"

import { messageKeys } from "@/lib/__tests__/catalogs"

import { dashboardHref, site } from "../site"

describe("site config", () => {
  it("normalizes both origins and names the site", () => {
    expect(site.name).toBe("@next-foundry")
    expect(site.url).toBe(new URL(site.url).origin)
    expect(site.dashboardUrl).toBe(new URL(site.dashboardUrl).origin)
  })

  it("has a label in every catalog for each nav and social key", async () => {
    for (const locale of ["en", "vi"] as const) {
      const layout = await messageKeys(locale, "layout")
      for (const { key } of site.nav) expect(layout).toContain(`nav.${key}`)
      for (const { key } of site.social)
        expect(layout).toContain(`footer.${key}`)
    }
  })

  it("links to the dashboard in the page's language", () => {
    expect(dashboardHref("/sign-in", "en")).toBe(`${site.dashboardUrl}/sign-in`)
    expect(dashboardHref("/sign-in", "vi")).toBe(
      `${site.dashboardUrl}/vi/sign-in`
    )
  })
})
