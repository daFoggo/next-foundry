import { defineI18n } from "fumadocs-core/i18n"
import { loader } from "fumadocs-core/source"
import { defineDocs } from "fumadocs-mdx/macro"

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

const content = defineDocs({ dir: "content", docs: { postprocess } })

// The engineering standards are read in place from the repo's docs/ folder, in English only.
// The glob stays one level deep, so docs/work/ is never published.
const standards = defineDocs({
  dir: "../../docs",
  docs: { files: ["*.md"], postprocess },
  meta: { files: [] },
})

export const contentSource = loader({
  baseUrl: "/docs",
  source: content.toFumadocsSource(),
  i18n,
})

export const standardsSource = loader({
  baseUrl: "/standards",
  source: standards.toFumadocsSource(),
  i18n,
})

export const sources = { docs: contentSource, standards: standardsSource }
export type SectionKey = keyof typeof sources
