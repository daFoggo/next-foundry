import { useTranslations } from "next-intl"

export default function Forbidden() {
  const t = useTranslations("errors")
  return <h1>{t("forbidden")}</h1>
}
