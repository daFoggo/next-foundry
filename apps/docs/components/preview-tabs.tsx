"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"

import { Button } from "@workspace/ui/components/button"

export function PreviewTabs({
  preview,
  code,
}: {
  preview: React.ReactNode
  code: React.ReactNode
}) {
  const t = useTranslations("preview")
  const [tab, setTab] = useState<"preview" | "code">("preview")

  return (
    <div className="overflow-hidden rounded-lg border">
      <div role="tablist" className="flex gap-1 border-b bg-muted/50 p-1">
        <Button
          role="tab"
          aria-selected={tab === "preview"}
          variant={tab === "preview" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setTab("preview")}
        >
          {t("preview")}
        </Button>
        <Button
          role="tab"
          aria-selected={tab === "code"}
          variant={tab === "code" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setTab("code")}
        >
          {t("code")}
        </Button>
      </div>
      {tab === "preview" ? (
        <div className="flex min-h-40 items-center justify-center p-6">
          {preview}
        </div>
      ) : (
        <div className="max-h-96 overflow-auto bg-code p-4 text-sm text-code-foreground">
          {code}
        </div>
      )}
    </div>
  )
}
