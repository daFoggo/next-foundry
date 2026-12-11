import { getLocale } from "next-intl/server"

import { DocShell } from "@/components/doc-shell"
import { contentSource } from "@/lib/source"

export default async function Layout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await getLocale()
  return (
    <DocShell tree={contentSource.getPageTree(locale)}>{children}</DocShell>
  )
}
