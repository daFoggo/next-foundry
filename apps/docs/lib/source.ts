import { loader } from "fumadocs-core/source"
import { defineDocs } from "fumadocs-mdx/macro"

const content = defineDocs({ dir: "content" })

// The engineering standards are read in place from the repo's docs/ folder.
// The glob stays one level deep, so docs/work/ is never published.
const standards = defineDocs({
  dir: "../../docs",
  docs: { files: ["*.md"] },
  meta: { files: [] },
})

export const contentSource = loader({
  baseUrl: "/docs",
  source: content.toFumadocsSource(),
})

export const standardsSource = loader({
  baseUrl: "/standards",
  source: standards.toFumadocsSource(),
})

export const sources = { docs: contentSource, standards: standardsSource }
export type SectionKey = keyof typeof sources
