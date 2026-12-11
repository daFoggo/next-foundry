import { useTranslations } from "next-intl"

import { Skeleton } from "@workspace/ui/components/skeleton"

export default function Loading() {
  const t = useTranslations("errors")
  return (
    <output className="grid gap-4">
      <span className="sr-only">{t("loading")}</span>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40 w-full" />
    </output>
  )
}
