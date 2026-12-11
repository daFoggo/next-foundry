import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { notFound } from "next/navigation"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getTranslations } from "next-intl/server"
import { locale as rootLocale } from "next/root-params"

import "@workspace/ui/globals.css"
import "../shiki.css"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { ThemeProvider } from "@/components/theme-provider"
import { routing } from "@/i18n/routing"
import { getNav } from "@/lib/nav"
import { cn } from "@workspace/ui/lib/utils"

const fontSans = Geist({ subsets: ["latin"], variable: "--font-sans" })
const fontMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" })

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta")
  return {
    title: { default: t("siteName"), template: `%s | ${t("siteName")}` },
    description: t("description"),
  }
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await rootLocale()
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  const t = await getTranslations("nav")

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn(fontSans.variable, fontMono.variable, "font-sans")}
    >
      <body className="bg-background text-foreground antialiased">
        <NextIntlClientProvider>
          <ThemeProvider>
            <SidebarProvider>
              <AppSidebar sections={await getNav(locale)} />
              <SidebarInset>
                <SidebarTrigger
                  className="m-2 md:hidden"
                  aria-label={t("openNavigation")}
                />
                <div className="mx-auto w-full max-w-4xl min-w-0 flex-1 px-4 py-8 md:px-8">
                  {children}
                </div>
              </SidebarInset>
            </SidebarProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
