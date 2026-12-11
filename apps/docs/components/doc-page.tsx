import type { MDXContent } from "mdx/types"
import { Fragment } from "react"
import type { TOCItemType } from "fumadocs-core/toc"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Toc } from "@/components/toc"
import { Link } from "@/i18n/navigation"
import type { Crumb } from "@/lib/nav"
import { getMdxComponents } from "@/mdx-components"

export interface LoadedPage {
  data: {
    title?: string
    description?: string
    load: () => Promise<{ body: MDXContent; toc: TOCItemType[] }>
  }
}

// Engineering files open with their own h1, so they skip the frontmatter title and description.
export async function DocPage({
  page,
  crumbs,
  showTitle = true,
}: {
  page: LoadedPage
  crumbs: Crumb[]
  showTitle?: boolean
}) {
  const { body: Body, toc } = await page.data.load()

  return (
    <div className="flex gap-8">
      <article className="min-w-0 flex-1">
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((crumb, index) => (
              <Fragment key={crumb.title}>
                {index > 0 ? <BreadcrumbSeparator /> : null}
                <BreadcrumbItem>
                  {crumb.url ? (
                    <BreadcrumbLink render={<Link href={crumb.url} />}>
                      {crumb.title}
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage>{crumb.title}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
        {showTitle && page.data.title ? (
          <h1 className="text-3xl font-semibold tracking-tight">
            {page.data.title}
          </h1>
        ) : null}
        {showTitle && page.data.description ? (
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
