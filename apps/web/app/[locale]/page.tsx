import type { Metadata } from "next"
import { hasLocale } from "next-intl"
import { getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"

import { Features } from "@/sections/features"
import { Hero } from "@/sections/hero"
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
  return (
    <>
      <Hero />
      <Features />
    </>
  )
}
