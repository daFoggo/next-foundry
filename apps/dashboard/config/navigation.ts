import type { Permission } from "./permissions"
import { can } from "./permissions"
import { HOME_PATH, INVOICES_PATH } from "./routes"

export type NavItem = {
  /** Key in `messages/<locale>/layout.json` under `nav`. */
  id: "home" | "invoices"
  href: string
  icon: "home" | "receipt"
  /** Absent: any signed-in user. */
  permission?: Permission
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: "home", href: HOME_PATH, icon: "home" },
  {
    id: "invoices",
    href: INVOICES_PATH,
    icon: "receipt",
    permission: "invoices:read",
  },
]

/** Hiding a link is not protection: the query and the action check the permission again. */
export function navigationFor(roles: readonly string[]): NavItem[] {
  return NAV_ITEMS.filter(
    (item) => !item.permission || can(roles, item.permission)
  )
}
