import type { Metadata } from "next"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getMessages } from "next-intl/server"
import { notFound } from "next/navigation"

import "@workspace/ui/globals.css"

import { site } from "@/config/site"
import { routing } from "@/i18n/routing"
import { jsonLd, organizationJsonLd } from "@/lib/seo"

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
    <html lang={locale}>
      <body className="antialiased">
        <NextIntlClientProvider messages={{ common }}>
          <main className="mx-auto flex max-w-lg flex-col gap-4 px-6 py-16">
            {children}
          </main>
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
