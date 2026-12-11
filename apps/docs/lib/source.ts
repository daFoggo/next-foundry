import { loader } from "fumadocs-core/source"
import { defineDocs } from "fumadocs-mdx/macro"

import { i18n } from "@/lib/i18n"

// The site never serves the processed Markdown (`_markdown`). Turning it off also drops the
// `fumadocs-core/server` import, which files outside the app folder cannot resolve.
const postprocess = { includeProcessedMarkdown: false }

const content = defineDocs({ dir: "content", docs: { postprocess } })

// The engineering pages are read in place from the repo's docs/ folder, in English only.
// The glob stays one level deep and skips debt.md, so docs/work/ and the debt list are not published.
// docs/meta.json orders them and marks the folder as a sidebar tab.
const engineering = defineDocs({
  dir: "../../docs",
  docs: { files: ["*.md", "!debt.md"], postprocess },
  meta: { files: ["meta.json"] },
})

// One tree: the content folders (Get started, Design, Blocks) plus docs/ placed under `engineering/`.
const files: ReturnType<typeof content.toFumadocsSource>["files"] = [
  ...content.toFumadocsSource().files,
  ...engineering
    .toFumadocsSource()
    .files.map((file) =>
      Object.assign({}, file, { path: `engineering/${file.path}` })
    ),
]

export const source = loader({ baseUrl: "/", source: { files }, i18n })
