import { readFile } from "node:fs/promises"
import path from "node:path"

import { highlight } from "fumadocs-core/highlight"
import { cacheLife } from "next/cache"

import { CopyButton } from "@/components/copy-button"
import { PreviewTabs } from "@/components/preview-tabs"
import { siteUrl } from "@/lib/site"
import { blocks, type BlockName } from "@/registry/blocks"

export async function ComponentPreview({ name }: { name: BlockName }) {
  "use cache"
  // The source file only changes with a deploy.
  cacheLife("max")

  const Example = blocks[name]
  const source = await readFile(
    path.join(process.cwd(), "registry/blocks", `${name}.tsx`),
    "utf8"
  )
  const code = await highlight(source, {
    lang: "tsx",
    themes: { light: "github-light", dark: "github-dark" },
  })
  const command = `pnpm dlx shadcn@latest add ${siteUrl}/r/${name}.json`

  return (
    <div className="not-prose my-6 flex flex-col gap-3">
      <PreviewTabs preview={<Example />} code={code} />
      <div className="flex items-center justify-between rounded-lg border bg-muted/50 py-1 pr-1 pl-3">
        <code className="overflow-x-auto font-mono text-xs whitespace-nowrap">
          {command}
        </code>
        <CopyButton text={command} />
      </div>
    </div>
  )
}
