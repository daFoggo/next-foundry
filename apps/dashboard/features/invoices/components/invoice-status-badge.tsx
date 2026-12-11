import { useTranslations } from "next-intl"

import { Badge } from "@workspace/ui/components/badge"

import type { InvoiceStatus } from "../schemas"

const VARIANTS = {
  draft: "outline",
  sent: "secondary",
  paid: "default",
  void: "destructive",
} as const

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const t = useTranslations("invoices.status")
  return <Badge variant={VARIANTS[status]}>{t(status)}</Badge>
}
