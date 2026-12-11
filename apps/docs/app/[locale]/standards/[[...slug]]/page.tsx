import Link from "next/link"
import { notFound } from "next/navigation"

import { DocPage } from "@/components/doc-page"
import { standardsSource } from "@/lib/source"

export function generateStaticParams() {
  return standardsSource.generateParams()
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}) {
  const { slug } = await params
  if (!slug) {
    return (
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Standards</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          The engineering standards from the repository&apos;s docs/ folder.
        </p>
        <ul className="mt-6 ml-6 list-disc">
          {standardsSource.getPages().map((item) => (
            <li key={item.url} className="mt-1.5">
              <Link href={item.url} className="underline underline-offset-4">
                {item.data.title ?? item.url}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    )
  }
  const page = standardsSource.getPage(slug)
  if (!page) {
    notFound()
  }
  return <DocPage page={page} showTitle={false} />
}
