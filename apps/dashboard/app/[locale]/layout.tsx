import type { Metadata } from "next"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { BRAND_NAME } from "@workspace/brand/config"
import { notFound } from "next/navigation"

import "@workspace/ui/globals.css"

import { routing } from "@/i18n/routing"

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export const metadata: Metadata = { title: BRAND_NAME }

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  return (
    <html lang={locale}>
      <body className="antialiased">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
