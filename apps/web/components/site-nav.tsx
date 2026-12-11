import { useLocale, useTranslations } from "next-intl"

import { LocaleSwitch } from "@/components/locale-switch"
import { dashboardHref, site } from "@/config/site"
import { Link } from "@/i18n/navigation"

/** Bare links between the pages, the dashboard and the languages. No styling by design. */
export function SiteNav() {
  const t = useTranslations("layout")
  const locale = useLocale()
  return (
    <nav aria-label={t("nav.label")} className="flex flex-wrap gap-4 p-4">
      {site.nav.map(({ key, href }) => (
        <Link key={key} href={href} className="underline">
          {t(`nav.${key}`)}
        </Link>
      ))}
      <a href={dashboardHref("/sign-in", locale)} className="underline">
        {t("dashboard")}
      </a>
      <LocaleSwitch />
    </nav>
  )
}
