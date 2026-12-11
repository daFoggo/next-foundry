import { DocShell } from "@/components/doc-shell"
import { contentSource } from "@/lib/source"

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DocShell tree={contentSource.getPageTree()}>{children}</DocShell>
}
