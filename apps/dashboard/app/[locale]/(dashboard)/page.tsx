import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { verifySession } from "@/lib/dal"

export default function HomePage() {
  return (
    <Suspense fallback={<Skeleton className="h-16 w-full" />}>
      <Home />
    </Suspense>
  )
}

async function Home() {
  const [session, t] = await Promise.all([
    verifySession(),
    getTranslations("layout.home"),
  ])
  return (
    <div>
      <h1 className="text-xl font-medium">
        {t("title", { name: session.name ?? session.email ?? session.userId })}
      </h1>
      <p>{t("description")}</p>
      <p>
        {session.roles.length > 0 ? session.roles.join(", ") : t("noRoles")}
      </p>
    </div>
  )
}
