import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { locale as rootLocale } from "next/root-params"
import { Suspense } from "react"

import { alternates } from "@/lib/alternates"
import { source } from "@/lib/source"
import { getMdxComponents } from "@/mdx-components"

type Props = { params: Promise<{ slug?: string[] }> }

export function generateStaticParams() {
  return source.generateParams("slug", "locale")
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = source.getPage(slug, await rootLocale())
  if (!page) {
    return {}
  }
  return {
    title: page.data.title,
    description: page.data.description,
    ...alternates(page.url),
  }
}

/** `params` is URL data: read it under Suspense so every link shares one prefetched app shell. */
export default function Page({ params }: Props) {
  return (
    <Suspense>
      <Doc params={params} />
    </Suspense>
  )
}

async function Doc({ params }: Props) {
  const { slug } = await params
  const locale = await rootLocale()
  const page = source.getPage(slug, locale)
  if (!page) {
    notFound()
  }
  const { body: Body, toc } = await page.data.load()
  // Engineering files open with their own h1, so they skip the frontmatter title.
  const ownTitle =
    page.path.startsWith("engineering/") &&
    page.path !== "engineering/index.mdx"

  return (
    <DocsPage toc={toc}>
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
