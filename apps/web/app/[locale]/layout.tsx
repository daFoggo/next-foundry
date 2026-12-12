import type { Metadata } from "next"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getMessages } from "next-intl/server"
import { Geist, Geist_Mono } from "next/font/google"
import { notFound } from "next/navigation"

import "@workspace/ui/globals.css"
import { cn } from "@workspace/ui/lib/utils"

import { SiteNav } from "@/components/site-nav"
import { site } from "@/config/site"
import { routing } from "@/i18n/routing"
import { jsonLd, organizationJsonLd } from "@/lib/seo"

const fontSans = Geist({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
})
const fontMono = Geist_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-mono",
})

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  // Makes relative canonicals and hreflang links absolute.
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  // Client components read only the common namespace; page copy stays on the server.
  const { common } = await getMessages()

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn(fontSans.variable, fontMono.variable, "font-sans")}
    >
      <body className="antialiased">
        <NextIntlClientProvider messages={{ common }}>
          <SiteNav />
          <main className="p-4">{children}</main>
        </NextIntlClientProvider>
        <script
          type="application/ld+json"
          // The documented way to inline JSON-LD (guides/json-ld.md); jsonLd() escapes `<`.
          // oxlint-disable-next-line react/no-danger -- JSON-LD, escaped by jsonLd()
          dangerouslySetInnerHTML={{ __html: jsonLd(organizationJsonLd()) }}
        />
      </body>
    </html>
  )
}
