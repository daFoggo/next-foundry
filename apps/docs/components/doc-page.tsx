import type { MDXContent } from "mdx/types"
import type { TOCItemType } from "fumadocs-core/toc"

import { Toc } from "@/components/toc"
import { getMdxComponents } from "@/mdx-components"

export interface LoadedPage {
  data: {
    title?: string
    description?: string
    load: () => Promise<{ body: MDXContent; toc: TOCItemType[] }>
  }
}

// Standards files open with their own h1, so they skip the frontmatter title.
export async function DocPage({
  page,
  showTitle = true,
}: {
  page: LoadedPage
  showTitle?: boolean
}) {
  const { body: Body, toc } = await page.data.load()

  return (
    <div className="flex gap-8">
      <article className="min-w-0 flex-1">
        {showTitle && page.data.title ? (
          <h1 className="text-3xl font-semibold tracking-tight">
            {page.data.title}
          </h1>
        ) : null}
        {page.data.description ? (
          <p className="mt-2 text-lg text-muted-foreground">
            {page.data.description}
          </p>
        ) : null}
        <Body components={getMdxComponents()} />
      </article>
      <Toc items={toc} />
    </div>
  )
}
