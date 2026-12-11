import { DocShell } from "@/components/doc-shell"
import { standardsSource } from "@/lib/source"

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DocShell tree={standardsSource.getPageTree()}>{children}</DocShell>
}
