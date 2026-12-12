import { readFileSync, readdirSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { redirects } from "../lib/redirects"
import { pages } from "./pages"

const sections = ["get-started", "engineering", "design", "blocks"]

describe("site structure", () => {
  it.each(["en", "vi"])(
    "has an index page for every section in %s",
    (locale) => {
      for (const section of sections) {
        expect(pages.has(`${locale === "en" ? "" : "/vi"}/${section}`)).toBe(
          true
        )
      }
    }
  )

  it("lists the four sections on the home page, in order", () => {
    const home = pages.get("/") ?? ""
    const hrefs = sections.map((section) => home.indexOf(`href="/${section}"`))
    expect(hrefs.every((index) => index >= 0)).toBe(true)
    expect(hrefs).toEqual(hrefs.toSorted((a, b) => a - b))
  })

  it("redirects every old URL to a page that exists", () => {
    const missing = redirects
      // `:slug` only appears where the destination keeps the old name.
      .map(({ destination }) => destination)
      .filter((to) => !to.includes(":") && !pages.has(to))
    expect(missing).toEqual([])
  })

  it("sends the bare /en to / before the catch-all, whose empty path would loop", () => {
    const sources = redirects.map(({ source }) => source)
    expect(sources.indexOf("/en")).toBeGreaterThanOrEqual(0)
    expect(sources.indexOf("/en")).toBeLessThan(sources.indexOf("/en/:path*"))
  })

  it("publishes every file of docs/ except the debt list", () => {
    const kept = readdirSync(path.join(process.cwd(), "../../docs"))
      .filter((file) => file.endsWith(".md") && file !== "debt.md")
      .map((file) => file.replace(/\.md$/, ""))
    for (const slug of kept) {
      expect(pages.has(`/engineering/${slug}`)).toBe(true)
    }
  })
})

describe("design content", () => {
  const dir = path.join(process.cwd(), "content/design")
  const files = (readdirSync(dir, { recursive: true }) as string[]).filter(
    (file) => file.endsWith(".mdx")
  )
  // Design pages stay true across stacks, so they name no framework and import nothing.
  const framework =
    /\b(React|Next\.js|Vue|Svelte|Angular|Solid|Astro|Remix|Tailwind|shadcn|Radix|Base UI|Bootstrap)\b/

  it("has pages to check", () => {
    expect(files.length).toBeGreaterThan(0)
  })

  it.each(files)("%s names no framework", (file) => {
    const text = readFileSync(path.join(dir, file), "utf8")
    expect(text).not.toMatch(framework)
    expect(text).not.toMatch(/^import /m)
  })
})

describe("registry", () => {
  const registry = JSON.parse(
    readFileSync(path.join(process.cwd(), "registry.json"), "utf8")
  ) as {
    items: { name: string; type: string; meta?: Record<string, unknown> }[]
  }
  const blocks = registry.items.filter((item) => item.type === "registry:block")

  it("lists blocks and the utils item only", () => {
    const other = registry.items.filter(
      (item) => item.type !== "registry:block"
    )
    expect(other.map((item) => item.name)).toEqual(["utils"])
    expect(blocks.length).toBeGreaterThan(0)
  })

  it.each(blocks.map((block) => block.name))(
    "block %s has an origin, a licence and a list of changes",
    (name) => {
      const meta = blocks.find((block) => block.name === name)?.meta
      expect(typeof meta?.origin).toBe("string")
      expect(typeof meta?.license).toBe("string")
      expect(Array.isArray(meta?.changes) && meta.changes.length > 0).toBe(true)
    }
  )
})
