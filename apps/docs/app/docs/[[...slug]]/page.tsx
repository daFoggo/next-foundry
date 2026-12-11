import { notFound } from "next/navigation"

import { DocPage } from "@/components/doc-page"
import { contentSource } from "@/lib/source"

export function generateStaticParams() {
  return contentSource.generateParams()
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}) {
  const { slug } = await params
  const page = contentSource.getPage(slug)
  if (!page) {
    notFound()
  }
  return <DocPage page={page} />
}
