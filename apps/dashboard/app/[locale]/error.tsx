"use client"

import { useTranslations } from "next-intl"

import { Button } from "@workspace/ui/components/button"

/** Generic copy on purpose: details stay in the server log (docs/routing-and-layouts.md §6.1). */
export default function ErrorBoundary({ retry }: { retry: () => void }) {
  const t = useTranslations("errors")
  return (
    <main className="grid min-h-svh place-content-center gap-4 p-6 text-center">
      <h1 className="text-xl font-medium">{t("title")}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <Button variant="outline" onClick={() => retry()}>
        {useTranslations("common.actions")("retry")}
      </Button>
    </main>
  )
}
