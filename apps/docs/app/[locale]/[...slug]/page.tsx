import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getLocale } from "next-intl/server"

import { DocPage } from "@/components/doc-page"
import { alternates } from "@/lib/alternates"
import { getCrumbs, getNav } from "@/lib/nav"
import { contentSource, engineeringSource, findPage } from "@/lib/source"

export function generateStaticParams() {
  return [
    ...contentSource.generateParams("slug", "locale"),
    ...engineeringSource
      .generateParams("slug", "locale")
      .map(({ locale, slug }) => ({ locale, slug: ["engineering", ...slug] })),
  ]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>
}): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const page = findPage(slug, locale)
  if (!page) {
    return {}
  }
  return {
    title: page.data.title,
    description: page.data.description,
    ...alternates(locale, page.url),
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string[] }>
}) {
  const { slug } = await params
  const locale = await getLocale()
  const page = findPage(slug, locale)
  if (!page) {
    notFound()
  }
  const crumbs = getCrumbs(await getNav(locale), page.url)
  // Engineering pages open with their own h1 and have no `slug` of their own in content/.
  return (
    <DocPage
      page={page}
      crumbs={crumbs}
      showTitle={slug[0] !== "engineering" || slug.length === 1}
    />
  )
}
