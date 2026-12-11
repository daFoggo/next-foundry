import type { Metadata } from "next"
import { hasLocale, useTranslations } from "next-intl"
import { getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"

import { site } from "@/config/site"
import { routing } from "@/i18n/routing"
import { pageMetadata } from "@/lib/seo"

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "about.meta" })
  return pageMetadata({
    locale,
    path: "/about",
    title: t("title"),
    description: t("description"),
  })
}

const POINTS = ["small", "documented", "replaceable"] as const

export default function AboutPage() {
  const t = useTranslations("about")
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-16">
      <h1 className="font-heading text-3xl font-semibold">
        {t("title", { name: site.name })}
      </h1>
      <p className="text-muted-foreground">{t("intro", { name: site.name })}</p>
      <h2 className="font-heading text-xl font-semibold">
        {t("points.title")}
      </h2>
      <ul className="flex list-disc flex-col gap-2 ps-6">
        {POINTS.map((point) => (
          <li key={point}>{t(`points.items.${point}`)}</li>
        ))}
      </ul>
    </article>
  )
}
