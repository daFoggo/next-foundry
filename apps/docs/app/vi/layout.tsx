import type { Metadata } from "next"

import { RootShell } from "@/components/root-shell"

export const metadata: Metadata = {
  title: { default: "next-foundry docs", template: "%s | next-foundry docs" },
  description:
    "Engineering guides, design principles and a gallery of blocks for next-foundry.",
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootShell locale="vi">{children}</RootShell>
}
