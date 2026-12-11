import { readFile } from "node:fs/promises"
import path from "node:path"

import { highlight } from "fumadocs-core/highlight"

import { CopyButton } from "@/components/copy-button"
import { PreviewTabs } from "@/components/preview-tabs"
import { examples, type ExampleName } from "@/registry/examples"

// Set REGISTRY_URL to the deployed docs origin so the copied command resolves.
const registryUrl =
  process.env.NEXT_PUBLIC_REGISTRY_URL ?? "http://localhost:3002"

export async function ComponentPreview({ name }: { name: ExampleName }) {
  const Example = examples[name]
  const source = await readFile(
    path.join(process.cwd(), "registry/examples", `${name}.tsx`),
    "utf8"
  )
  const code = await highlight(source, {
    lang: "tsx",
    themes: { light: "github-light", dark: "github-dark" },
  })
  const command = `pnpm dlx shadcn@latest add ${registryUrl}/r/${name}.json`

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
