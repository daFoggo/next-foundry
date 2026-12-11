import { describe, expect, it } from "vitest"

import { built, pages, root } from "./pages"
import { existsSync } from "node:fs"

describe("built pages", () => {
  it("has built pages", () => {
    expect(existsSync(root), "run `next build` before the link test").toBe(true)
  })

  it("renders both locales", () => {
    expect([...pages.keys()]).toEqual(
      expect.arrayContaining([
        "/en",
        "/vi",
        "/vi/blocks/login-form",
        "/en/engineering/adding-a-feature",
      ])
    )
  })

  it("does not publish the debt list or the work notes", () => {
    const published = [...pages.keys()].filter((route) =>
      /\/(debt|work)(\/|$)/.test(route)
    )
    expect(published).toEqual([])
  })

  it("links only to pages and anchors that exist", () => {
    const broken: string[] = []
    for (const [from, html] of pages) {
      for (const [, raw] of html.matchAll(/<a [^>]*?href="([^"]*)"/g)) {
        const href = raw!.replaceAll("&amp;", "&")
        // Anchors, the API and static files are not routes; external links are not crawled.
        if (!href.startsWith("/") && !href.startsWith("#")) continue
        const [target = "", hash = ""] = href.split("#")
        const served = (target.split("?")[0] ?? "").replace(/\/$/, "") || "/"
        if (served.startsWith("/api/") || served.startsWith("/r/")) continue
        const page = pages.get(target ? built(served) : from)
        if (page === undefined) {
          broken.push(`${from} -> ${href}`)
        } else if (hash && !page.includes(`id="${hash}"`)) {
          broken.push(`${from} -> ${href} (no anchor)`)
        }
      }
    }
    expect(broken).toEqual([])
  })
})
