"use client"

import { useTranslations } from "next-intl"

export default function ErrorPage() {
  const t = useTranslations("errors")
  return <p>{t("title")}</p>
}
