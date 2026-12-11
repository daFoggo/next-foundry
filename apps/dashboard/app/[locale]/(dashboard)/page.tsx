import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { INVOICES_PATH } from "@/config/routes"
import { can } from "@/config/permissions"
import { Link } from "@/i18n/navigation"
import { verifySession } from "@/lib/dal"

export default function HomePage() {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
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
    <div className="grid gap-6">
      <div>
        <h1 className="text-xl font-medium">
          {t("title", {
            name: session.name ?? session.email ?? session.userId,
          })}
        </h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {can(session.roles, "invoices:read") && (
          <Card>
            <CardHeader>
              <CardTitle>
                <Link href={INVOICES_PATH}>{t("invoicesCard")}</Link>
              </CardTitle>
              <CardDescription>{t("invoicesHint")}</CardDescription>
            </CardHeader>
          </Card>
        )}
        <Card>
          <CardHeader>
            <CardTitle>{t("rolesCard")}</CardTitle>
          </CardHeader>
          <CardContent>
            {session.roles.length > 0 ? session.roles.join(", ") : t("noRoles")}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
