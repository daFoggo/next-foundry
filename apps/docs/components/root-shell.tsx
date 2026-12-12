import { DocsLayout } from "fumadocs-ui/layouts/docs"
import { RootProvider } from "fumadocs-ui/provider/next"

import "@/app/global.css"
import { provider } from "@/lib/i18n-ui"
import { repoUrl } from "@/lib/site"
import { source } from "@/lib/source"

/** The root layout of one language: the stock provider and docs layout around every page. */
export function RootShell({
  locale,
  children,
}: {
  locale: string
  children: React.ReactNode
}) {
  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider i18n={provider(locale)}>
          <DocsLayout
            tree={source.getPageTree(locale)}
            nav={{ title: "next-foundry" }}
            githubUrl={repoUrl}
            i18n
          >
            {children}
          </DocsLayout>
        </RootProvider>
      </body>
    </html>
  )
}
