import { useLocale, useTranslations } from "next-intl"

import { Brand } from "@workspace/brand/components/brand"
import { buttonVariants } from "@workspace/ui/components/button"

import { LocaleSwitch } from "@/components/locale-switch"
import { ThemeToggle } from "@/components/theme-toggle"
import { dashboardHref, site } from "@/config/site"
import { Link } from "@/i18n/navigation"

export function SiteHeader() {
  const t = useTranslations("layout")
  const locale = useLocale()
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <Link href="/">
            <Brand />
          </Link>
          <nav aria-label={t("nav.label")} className="flex items-center gap-4">
            {site.nav.map(({ key, href }) => (
              <Link
                key={key}
                href={href}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                {t(`nav.${key}`)}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <LocaleSwitch />
          <ThemeToggle />
          <a
            href={dashboardHref("/sign-in", locale)}
            className={buttonVariants({ size: "sm" })}
          >
            {t("dashboard")}
          </a>
        </div>
      </div>
    </header>
  )
}
