import { readFile } from "node:fs/promises"
import path from "node:path"

import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock"
import { Tab, Tabs } from "fumadocs-ui/components/tabs"
import { cacheLife } from "next/cache"

import { siteUrl } from "@/lib/site"
import { blocks, type BlockName } from "@/registry/blocks"

const labels = {
  en: ["Preview", "Code"],
  vi: ["Xem trước", "Mã"],
} as const

export async function ComponentPreview({
  name,
  locale,
}: {
  name: BlockName
  locale: string
}) {
  "use cache"
  // The source file only changes with a deploy.
  cacheLife("max")

  const Example = blocks[name]
  const source = await readFile(
    path.join(process.cwd(), "registry/blocks", `${name}.tsx`),
    "utf8"
  )
  const [preview, code] = locale === "vi" ? labels.vi : labels.en

  return (
    <>
      <Tabs items={[preview, code]}>
        <Tab value={preview}>
          <Example />
        </Tab>
        <Tab value={code}>
          <DynamicCodeBlock lang="tsx" code={source} />
        </Tab>
      </Tabs>
      <DynamicCodeBlock
        lang="bash"
        code={`pnpm dlx shadcn@latest add ${siteUrl}/r/${name}.json`}
      />
    </>
  )
}
