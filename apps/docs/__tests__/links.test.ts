import { existsSync, readFileSync, readdirSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

// Crawls the prerendered pages of `next build`: run `pnpm test` (it builds first).
const root = path.join(process.cwd(), ".next/server/app")

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return htmlFiles(full)
    return entry.name.endsWith(".html") ? [full] : []
  })
}

// A catch-all index (`standards/[[...slug]].html`) answers its parent URL (`/standards`).
const route = (file: string) =>
  "/" +
  path
    .relative(root, file)
    .replaceAll("\\", "/")
    .replace(/\.html$/, "")
    .replace(/\/\[\[\.\.\.slug\]\]$/, "")

describe("built pages", () => {
  it("has built pages", () => {
    expect(existsSync(root), "run `next build` before the link test").toBe(true)
  })

  const pages = new Map(
    htmlFiles(root)
      .filter((file) => /^\/(en|vi)(\/|$)/.test(route(file)))
      .map((file) => [route(file), readFileSync(file, "utf8")])
  )

  it("renders both locales", () => {
    expect([...pages.keys()]).toEqual(
      expect.arrayContaining(["/en", "/vi", "/vi/docs/components/button"])
    )
  })

  it("links only to pages and anchors that exist", () => {
    const broken: string[] = []
    for (const [from, html] of pages) {
      for (const [, raw] of html.matchAll(/<a [^>]*?href="([^"]*)"/g)) {
        const href = raw!.replaceAll("&amp;", "&")
        // Anchors, the API and static files are not routes; external links are not crawled.
        if (!href.startsWith("/") && !href.startsWith("#")) continue
        const [target = "", hash = ""] = href.split("#")
        const to = (target.split("?")[0] || from).replace(/\/$/, "") || "/"
        if (to.startsWith("/api/") || to.startsWith("/r/")) continue
        const page = pages.get(to)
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
