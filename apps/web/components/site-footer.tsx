import { useTranslations } from "next-intl"

import { Separator } from "@workspace/ui/components/separator"

import { site } from "@/config/site"

export function SiteFooter() {
  const t = useTranslations("layout.footer")
  return (
    <footer className="mt-auto">
      <Separator />
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1 text-sm">
          <p className="font-medium">{site.name}</p>
          <p className="text-muted-foreground">{t("tagline")}</p>
          <p className="text-muted-foreground">
            {t("rights", { name: site.name })}
          </p>
        </div>
        <nav aria-label={t("social")} className="flex gap-4 text-sm">
          {site.social.map(({ key, href }) => (
            <a
              key={key}
              href={href}
              rel="noreferrer"
              className="text-muted-foreground hover:text-foreground"
            >
              {t(key)}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  )
}
