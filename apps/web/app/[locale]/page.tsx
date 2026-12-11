import type { Metadata } from "next"
import { hasLocale, useTranslations } from "next-intl"
import { getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"

import { routing } from "@/i18n/routing"
import { pageMetadata } from "@/lib/seo"

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "home.meta" })
  return pageMetadata({
    locale,
    path: "/",
    title: t("title"),
    description: t("description"),
  })
}

export default function HomePage() {
  const t = useTranslations("home.hero")
  return (
    <>
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p>{t("description")}</p>
    </>
  )
}
