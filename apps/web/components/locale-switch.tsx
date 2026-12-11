"use client"

import { useLocale, useTranslations } from "next-intl"

import { cn } from "@workspace/ui/lib/utils"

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
          className={cn(
            "rounded-md px-2 py-1 text-xs font-medium uppercase hover:bg-muted",
            locale === current
              ? "bg-muted text-foreground"
              : "text-muted-foreground"
          )}
        >
          {locale}
        </Link>
      ))}
    </nav>
  )
}
