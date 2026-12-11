"use client"

import { LanguagesIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Link, usePathname } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"

// Each language names itself, so the label does not change with the active locale.
const labels = { en: "English", vi: "Tiếng Việt" } as const

export function LanguageSwitch() {
  const t = useTranslations("nav")
  const active = useLocale()
  const pathname = usePathname()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label={t("language")} />
        }
      >
        <LanguagesIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {routing.locales.map((locale) => (
          <DropdownMenuItem
            key={locale}
            render={<Link href={pathname} locale={locale} lang={locale} />}
            aria-current={locale === active ? "true" : undefined}
          >
            {labels[locale]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
