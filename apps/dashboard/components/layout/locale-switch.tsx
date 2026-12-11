"use client"

import { useLocale, useTranslations } from "next-intl"

import { Link, usePathname } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"

export function LocaleSwitch() {
  const t = useTranslations("common.language")
  const active = useLocale()
  const pathname = usePathname()

  return (
    <nav aria-label={t("label")} className="flex gap-4">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          aria-current={locale === active ? "true" : undefined}
          className="underline"
        >
          {t(locale)}
        </Link>
      ))}
    </nav>
  )
}
