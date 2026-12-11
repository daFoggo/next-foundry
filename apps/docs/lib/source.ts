import { defineI18n } from "fumadocs-core/i18n"
import { loader } from "fumadocs-core/source"
import { pageSchema } from "fumadocs-core/source/schema"
import { defineDocs } from "fumadocs-mdx/macro"
import { z } from "zod"

import { routing } from "@/i18n/routing"

// `hideLocale: "always"` keeps the prefix out of page.url: next-intl's Link adds the active one.
// A page without a `.vi.mdx` twin falls back to the English file.
const i18n = defineI18n({
  languages: [...routing.locales],
  defaultLanguage: routing.defaultLocale,
  hideLocale: "always",
  parser: "dot",
})

// The site never serves the processed Markdown (`_markdown`). Turning it off also drops the
// `fumadocs-core/server` import, which files outside the app folder cannot resolve.
const postprocess = { includeProcessedMarkdown: false }

export const groups = [
  "guides",
  "architecture",
  "standards",
  "reference",
] as const

const content = defineDocs({ dir: "content", docs: { postprocess } })

// The engineering pages are read in place from the repo's docs/ folder, in English only.
// docs/meta.json orders them and each file's `group` frontmatter places it in the sidebar.
// The glob stays one level deep and skips debt.md, so docs/work/ and the debt list are not published.
const engineering = defineDocs({
  dir: "../../docs",
  docs: {
    files: ["*.md", "!debt.md"],
    schema: pageSchema.extend({ group: z.enum(groups) }),
    postprocess,
  },
  meta: { files: ["meta.json"] },
})

// Get started, Engineering's index, Design and Blocks: mdx files with en and vi twins.
export const contentSource = loader({
  baseUrl: "/",
  source: content.toFumadocsSource(),
  i18n,
})

export const engineeringSource = loader({
  baseUrl: "/engineering",
  source: engineering.toFumadocsSource(),
  i18n,
})

/** Every page of the site: `slug` is the URL path without the locale. */
export function findPage(slug: string[], locale: string) {
  return slug[0] === "engineering" && slug.length > 1
    ? engineeringSource.getPage(slug.slice(1), locale)
    : contentSource.getPage(slug, locale)
}

export function allPages(locale: string) {
  return [
    ...contentSource.getPages(locale),
    ...engineeringSource.getPages(locale),
  ]
}
