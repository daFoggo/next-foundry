import { useLocale, useTranslations } from "next-intl"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { formatDate, formatMoney } from "@/i18n/format"

import type { Invoice } from "../schemas"
import { InvoiceStatusBadge } from "./invoice-status-badge"

export function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  const t = useTranslations("invoices")
  const locale = useLocale()

  if (invoices.length === 0)
    return (
      <p className="py-8 text-center text-muted-foreground">{t("empty")}</p>
    )

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("columns.number")}</TableHead>
          <TableHead>{t("columns.customer")}</TableHead>
          <TableHead className="text-end">{t("columns.amount")}</TableHead>
          <TableHead>{t("columns.status")}</TableHead>
          <TableHead>{t("columns.issuedAt")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.id}>
            <TableCell className="font-medium">{invoice.number}</TableCell>
            <TableCell>{invoice.customer}</TableCell>
            <TableCell className="text-end tabular-nums">
              {formatMoney(locale, invoice.amountCents, invoice.currency)}
            </TableCell>
            <TableCell>
              <InvoiceStatusBadge status={invoice.status} />
            </TableCell>
            <TableCell>{formatDate(locale, invoice.issuedAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
