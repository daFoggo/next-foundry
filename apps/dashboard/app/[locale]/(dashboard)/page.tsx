import { useTranslations } from "next-intl"
import { Suspense } from "react"

import { verifySession } from "@/lib/dal"

export default function HomePage() {
  const t = useTranslations("common")
  return (
    <main>
      <h1>{t("dashboard")}</h1>
      <Suspense fallback={null}>
        <SessionCheck />
      </Suspense>
    </main>
  )
}

async function SessionCheck() {
  await verifySession()
  return null
}
