import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

import { buttonVariants } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { INVOICES_PATH } from "@/config/routes"
import { InvoiceFilter } from "@/features/invoices/components/invoice-filter"
import { InvoiceTable } from "@/features/invoices/components/invoice-table"
import { getInvoices } from "@/features/invoices/queries"
import { parseStatusFilter } from "@/features/invoices/schemas"
import { Link } from "@/i18n/navigation"

export default async function InvoicesPage({
  searchParams,
}: PageProps<"/[locale]/invoices">) {
  const t = await getTranslations("invoices")
  return (
    <div className="grid gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium">{t("title")}</h1>
          <p className="text-muted-foreground">{t("description")}</p>
        </div>
        <Link href={`${INVOICES_PATH}/new`} className={buttonVariants()}>
          {t("new")}
        </Link>
      </div>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <InvoiceList searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function InvoiceList({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/invoices">["searchParams"]
}) {
  const status = parseStatusFilter((await searchParams).status)
  const invoices = await getInvoices(status)
  return (
    <>
      <InvoiceFilter active={status} />
      <InvoiceTable invoices={invoices} />
    </>
  )
}
