import type { Metadata } from "next"
import { hasLocale, useLocale, useTranslations } from "next-intl"
import { getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"

import { buttonVariants } from "@workspace/ui/components/button"
import { LocaleSwitch } from "@/components/locale-switch"
import { dashboardHref, site } from "@/config/site"
import { routing } from "@/i18n/routing"
import { pageMetadata } from "@/lib/seo"

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "home" })
  return pageMetadata({
    locale,
    path: "/",
    title: site.name,
    description: t("description"),
  })
}

export default function HomePage() {
  const locale = useLocale()
  const t = useTranslations("home")
  return (
    <>
      <h1 className="text-2xl font-semibold">{site.name}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <nav aria-label={t("apps")} className="flex flex-wrap gap-2">
        <a className={buttonVariants()} href={dashboardHref("/", locale)}>
          {t("dashboard")}
        </a>
        {site.themeUrl && (
          <a
            className={buttonVariants({ variant: "outline" })}
            href={new URL("?lang=" + locale, site.themeUrl).href}
          >
            {t("theme")}
          </a>
        )}
      </nav>
      <LocaleSwitch />
    </>
  )
}
