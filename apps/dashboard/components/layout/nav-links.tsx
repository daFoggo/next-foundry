"use client"

import { Home, Receipt } from "lucide-react"

import { buttonVariants } from "@workspace/ui/components/button"

import { Link, usePathname } from "@/i18n/navigation"

const ICONS = { home: Home, receipt: Receipt } as const

export type NavLink = {
  id: string
  href: string
  label: string
  icon: keyof typeof ICONS
}

export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname()
  return (
    <>
      {links.map(({ id, href, label, icon }) => {
        const Icon = ICONS[icon]
        const active =
          href === "/" ? pathname === "/" : pathname.startsWith(href)
        return (
          <Link
            key={id}
            href={href}
            aria-current={active ? "page" : undefined}
            className={buttonVariants({
              variant: active ? "secondary" : "ghost",
              className: "justify-start",
            })}
          >
            <Icon aria-hidden />
            {label}
          </Link>
        )
      })}
    </>
  )
}
