import { useTranslations } from "next-intl"

import { buttonVariants } from "@workspace/ui/components/button"

import { HOME_PATH } from "@/config/routes"
import { Link } from "@/i18n/navigation"

/** Rendered by `forbidden()` in `requirePermission` (lib/dal.ts). */
export default function Forbidden() {
  const t = useTranslations("errors.forbidden")
  return (
    <main className="grid min-h-svh place-content-center gap-4 p-6 text-center">
      <h1 className="text-xl font-medium">{t("title")}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <Link href={HOME_PATH} className={buttonVariants({ variant: "outline" })}>
        {t("home")}
      </Link>
    </main>
  )
}
