import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"

import { buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { LanguageSwitch } from "@/components/language-switch"
import { ThemeToggle } from "@/components/theme-toggle"
import { Link } from "@/i18n/navigation"
import { alternates } from "@/lib/alternates"

export async function generateMetadata(): Promise<Metadata> {
  return alternates(await getLocale())
}

export default async function Home() {
  const t = await getTranslations("home")
  const nav = await getTranslations("nav")
  const entries = [
    {
      title: nav("components"),
      url: "/docs/components",
      text: t("componentsText"),
    },
    { title: nav("cookbook"), url: "/docs/cookbook", text: t("cookbookText") },
    { title: nav("standards"), url: "/standards", text: t("standardsText") },
  ]

  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col gap-8 px-4 py-16">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-semibold tracking-tight">
            {t("title")}
          </h1>
          <p className="text-lg text-muted-foreground">{t("lead")}</p>
        </div>
        <div className="flex gap-1">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {entries.map((entry) => (
          <Link key={entry.url} href={entry.url} className="rounded-xl">
            <Card size="sm" className="transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardTitle>{entry.title}</CardTitle>
                <CardDescription>{entry.text}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
      <div>
        <Link href="/docs/cookbook" className={buttonVariants()}>
          {t("start")}
        </Link>
      </div>
    </main>
  )
}
