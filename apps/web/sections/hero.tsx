import { useLocale, useTranslations } from "next-intl"

import { Badge } from "@workspace/ui/components/badge"
import { buttonVariants } from "@workspace/ui/components/button"

import { dashboardHref } from "@/config/site"
import { Link } from "@/i18n/navigation"

export function Hero() {
  const t = useTranslations("home.hero")
  const locale = useLocale()
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-24 text-center">
      <Badge variant="secondary">{t("eyebrow")}</Badge>
      <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
        {t("title")}
      </h1>
      <p className="text-lg text-muted-foreground">{t("description")}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <a
          href={dashboardHref("/sign-in", locale)}
          className={buttonVariants({ size: "lg" })}
        >
          {t("primary")}
        </a>
        <Link
          href="/about"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          {t("secondary")}
        </Link>
      </div>
    </section>
  )
}
