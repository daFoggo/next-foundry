import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { createInvoiceAction } from "@/features/invoices/actions"
import { InvoiceForm } from "@/features/invoices/components/invoice-form"
import { requirePermission } from "@/lib/dal"

export default async function NewInvoicePage() {
  const t = await getTranslations("invoices.form")
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-xl font-medium">{t("title")}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-64 max-w-md" />}>
        <WriteGate />
      </Suspense>
    </div>
  )
}

/** A viewer reaches the form's URL by hand: render forbidden.tsx instead of a form the action would refuse. */
async function WriteGate() {
  await requirePermission("invoices:write")
  return <InvoiceForm action={createInvoiceAction} />
}
