import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Link } from "@/i18n/navigation"
import { alternates } from "@/lib/alternates"
import { getNav } from "@/lib/nav"

export async function generateMetadata(): Promise<Metadata> {
  return alternates(await getLocale())
}

export default async function Home() {
  const t = await getTranslations("home")
  const sections = await getNav(await getLocale())

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-lg text-muted-foreground">{t("lead")}</p>
      </div>
      <div className="flex flex-col gap-4">
        {sections.map((section) => (
          <Link key={section.url} href={section.url} className="rounded-xl">
            <Card size="sm" className="transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardTitle>{section.title}</CardTitle>
                <CardDescription>
                  {t(`sections.${section.url.slice(1)}`)}
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
