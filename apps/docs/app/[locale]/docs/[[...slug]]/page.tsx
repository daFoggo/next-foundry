import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getLocale } from "next-intl/server"

import { DocPage } from "@/components/doc-page"
import { alternates } from "@/lib/alternates"
import { contentSource } from "@/lib/source"

export function generateStaticParams() {
  return contentSource.generateParams("slug", "locale")
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const page = contentSource.getPage(slug, locale)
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
  params: Promise<{ slug?: string[] }>
}) {
  const { slug } = await params
  const page = contentSource.getPage(slug, await getLocale())
  if (!page) {
    notFound()
  }
  return <DocPage page={page} />
}
