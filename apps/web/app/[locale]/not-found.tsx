import { useTranslations } from "next-intl"

import { buttonVariants } from "@workspace/ui/components/button"

import { Link } from "@/i18n/navigation"

export default function NotFound() {
  const t = useTranslations("errors.notFound")
  return (
    <div className="grid place-content-center justify-items-center gap-4 px-4 py-24 text-center">
      <h1 className="font-heading text-2xl font-semibold">{t("title")}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        {t("home")}
      </Link>
    </div>
  )
}
