import { useTranslations } from "next-intl"

export default function SignInPage() {
  const t = useTranslations("common")
  return (
    <main>
      <h1>{t("dashboard")}</h1>
    </main>
  )
}
