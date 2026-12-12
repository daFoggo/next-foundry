import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { alternates } from "@/lib/alternates"
import { source } from "@/lib/source"
import { getMdxComponents } from "@/mdx-components"

export type DocParams = Promise<{ slug?: string[] }>

export function docParams(locale: string) {
  return source
    .generateParams("slug", "locale")
    .filter((params) => params.locale === locale)
    .map(({ slug }) => ({ slug }))
}

export async function docMetadata(
  params: DocParams,
  locale: string
): Promise<Metadata> {
  const page = source.getPage((await params).slug, locale)
  return page
    ? {
        title: page.data.title,
        description: page.data.description,
        ...alternates(page.url),
      }
    : {}
}

/** `params` is URL data: read it under Suspense so every link shares one prefetched app shell. */
export function Doc({ params, locale }: { params: DocParams; locale: string }) {
  return (
    <Suspense>
      <DocContent params={params} locale={locale} />
    </Suspense>
  )
}

async function DocContent({
  params,
  locale,
}: {
  params: DocParams
  locale: string
}) {
  const page = source.getPage((await params).slug, locale)
  if (!page) {
    notFound()
  }
  const { body: Body, toc } = await page.data.load()
  // Development files open with their own h1, so they skip the frontmatter title.
  const ownTitle =
    page.path.startsWith("development/") &&
    page.path !== "development/index.mdx"

  return (
    // The page's own h1 is the title, so it stays out of "On this page".
    <DocsPage toc={ownTitle ? toc.filter((item) => item.depth > 1) : toc}>
      {ownTitle ? null : <DocsTitle>{page.data.title}</DocsTitle>}
      {ownTitle ? null : (
        <DocsDescription>{page.data.description}</DocsDescription>
      )}
      <DocsBody>
        <Body components={getMdxComponents(page, locale)} />
      </DocsBody>
    </DocsPage>
  )
}
