import { Suspense } from "react"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { LocaleSwitch } from "@/components/layout/locale-switch"
import { SidebarNav } from "./_components/sidebar-nav"
import { UserMenuSlot } from "./_components/user-menu-slot"
import { siteConfig } from "@/config/site"

/** The frame is static; the parts that read the session stream in under their own boundary. */
export default function DashboardLayout({
  children,
}: LayoutProps<"/[locale]">) {
  return (
    <div className="min-h-svh md:flex">
      <aside className="border-b p-3 md:w-56 md:shrink-0 md:border-e md:border-b-0">
        <p className="mb-3 px-2 font-medium">{siteConfig.name}</p>
        <Suspense fallback={<Skeleton className="h-16 w-full" />}>
          <SidebarNav />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-2 border-b p-3">
          <LocaleSwitch />
          <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
            <UserMenuSlot />
          </Suspense>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
