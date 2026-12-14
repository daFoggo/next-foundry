"use client"

import { useLocale, useTranslations } from "next-intl"

import { buttonVariants } from "@workspace/ui/components/button"

import { Link, usePathname } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"

/** The same page in each language; the current one is marked. */
export function LocaleSwitch() {
  const t = useTranslations("common.language")
  const current = useLocale()
  const pathname = usePathname()
  return (
    <nav aria-label={t("label")} className="flex items-center gap-1">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          lang={locale}
          aria-label={t(locale)}
          aria-current={locale === current ? "true" : undefined}
          className={buttonVariants({
            variant: locale === current ? "secondary" : "ghost",
            size: "sm",
          })}
        >
          {locale}
        </Link>
      ))}
    </nav>
  )
}
