import { getLocale } from "next-intl/server"

import { DocShell } from "@/components/doc-shell"
import { standardsSource } from "@/lib/source"

export default async function Layout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await getLocale()
  return (
    <DocShell tree={standardsSource.getPageTree(locale)}>{children}</DocShell>
  )
}
