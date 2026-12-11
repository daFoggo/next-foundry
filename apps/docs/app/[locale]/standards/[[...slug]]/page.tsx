import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getLocale, getTranslations } from "next-intl/server"

import { DocPage } from "@/components/doc-page"
import { Link } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import { alternates } from "@/lib/alternates"
import { standardsSource } from "@/lib/source"

export function generateStaticParams() {
  // The index (`/standards`) is this page itself, not a file in docs/, so add its params.
  return [
    ...standardsSource.generateParams("slug", "locale"),
    ...routing.locales.map((locale) => ({ locale, slug: [] })),
  ]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const page = standardsSource.getPage(slug, locale)
  return {
    title: page?.data.title ?? (await getTranslations("standards"))("title"),
    ...alternates(locale, page?.url ?? "/standards"),
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}) {
  const { slug } = await params
  const locale = await getLocale()
  if (!slug) {
    const t = await getTranslations("standards")
    const pages = standardsSource.getPages(locale)
    return (
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-lg text-muted-foreground">{t("lead")}</p>
        <p className="mt-2 text-muted-foreground">{t("englishOnly")}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("count", { count: pages.length })}
        </p>
        <ul className="mt-6 ml-6 list-disc">
          {pages.map((item) => (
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
  const page = standardsSource.getPage(slug, locale)
  if (!page) {
    notFound()
  }
  return <DocPage page={page} showTitle={false} />
}
