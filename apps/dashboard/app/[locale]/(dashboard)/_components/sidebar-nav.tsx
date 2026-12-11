import { getTranslations } from "next-intl/server"

import { navigationFor } from "@/config/navigation"
import { verifySession } from "@/lib/dal"

import { NavLinks } from "@/components/layout/nav-links"

/** Request-time: the links depend on the roles. Render it under `<Suspense>`. */
export async function SidebarNav() {
  const [session, t] = await Promise.all([
    verifySession(),
    getTranslations("layout.nav"),
  ])
  const links = navigationFor(session.roles).map(({ id, href, icon }) => ({
    id,
    href,
    icon,
    label: t(id),
  }))
  return (
    <nav aria-label={t("label")} className="flex gap-1 md:flex-col">
      <NavLinks links={links} />
    </nav>
  )
}
