import { useTranslations } from "next-intl"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

const ITEMS = ["typed", "localized", "fast"] as const

export function Features() {
  const t = useTranslations("home.features")
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-8 px-4 pb-24">
      <h2 className="text-center font-heading text-2xl font-semibold">
        {t("title")}
      </h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {ITEMS.map((item) => (
          <Card key={item}>
            <CardHeader>
              <CardTitle>{t(`items.${item}.title`)}</CardTitle>
              <CardDescription>
                {t(`items.${item}.description`)}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  )
}
