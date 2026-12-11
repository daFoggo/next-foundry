import { getTranslations } from "next-intl/server"

import { navigationFor } from "@/config/navigation"
import { signOutAction } from "@/features/auth/actions"
import { Link } from "@/i18n/navigation"
import { verifySession } from "@/lib/dal"

/** Request-time: the links depend on the roles. Render it under `<Suspense>`. Bare on purpose. */
export async function DashboardNav() {
  const [session, t, tc] = await Promise.all([
    verifySession(),
    getTranslations("layout"),
    getTranslations("common.actions"),
  ])
  return (
    <nav aria-label={t("nav.label")} className="flex flex-wrap gap-4">
      {navigationFor(session.roles).map(({ id, href }) => (
        <Link key={id} href={href} className="underline">
          {t(`nav.${id}`)}
        </Link>
      ))}
      <span>{session.name ?? session.email ?? session.userId}</span>
      <form action={signOutAction}>
        <button type="submit" className="underline">
          {tc("signOut")}
        </button>
      </form>
    </nav>
  )
}
