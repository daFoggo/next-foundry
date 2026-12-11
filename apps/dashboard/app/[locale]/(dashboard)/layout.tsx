import { Suspense } from "react"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { LocaleSwitch } from "@/components/layout/locale-switch"
import { DashboardNav } from "./_components/dashboard-nav"

/** Bare frame: the nav streams in under its own boundary because it reads the session. */
export default function DashboardLayout({
  children,
}: LayoutProps<"/[locale]">) {
  return (
    <div className="grid gap-4 p-4">
      <Suspense fallback={<Skeleton className="h-6 w-full" />}>
        <DashboardNav />
      </Suspense>
      <LocaleSwitch />
      <main>{children}</main>
    </div>
  )
}
