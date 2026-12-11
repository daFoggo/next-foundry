import { DocsLayout } from "fumadocs-ui/layouts/docs"
import { RootProvider } from "fumadocs-ui/provider/next"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { locale as rootLocale } from "next/root-params"

import "../global.css"
import { i18n } from "@/lib/i18n"
import { provider } from "@/lib/i18n-ui"
import { source } from "@/lib/source"

export function generateStaticParams() {
  return i18n.languages.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  title: { default: "next-foundry docs", template: "%s | next-foundry docs" },
  description:
    "Engineering guides, design principles and a gallery of blocks for next-foundry.",
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await rootLocale()
  if (!(i18n.languages as readonly string[]).includes(locale)) {
    notFound()
  }

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider i18n={provider(locale)}>
          <DocsLayout
            tree={source.getPageTree(locale)}
            nav={{ title: "next-foundry" }}
            i18n
          >
            {children}
          </DocsLayout>
        </RootProvider>
      </body>
    </html>
  )
}
