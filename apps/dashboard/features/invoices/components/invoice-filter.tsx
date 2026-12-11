import { useTranslations } from "next-intl"

import { buttonVariants } from "@workspace/ui/components/button"

import { INVOICES_PATH } from "@/config/routes"
import { Link } from "@/i18n/navigation"

import { INVOICE_STATUSES, type InvoiceStatus } from "../schemas"

/** The filter lives in the URL (`?status=`), so a reload or a shared link keeps it. */
export function InvoiceFilter({ active }: { active?: InvoiceStatus }) {
  const t = useTranslations("invoices")
  const variant = (selected: boolean) => (selected ? "default" : "outline")

  return (
    <nav aria-label={t("filter.label")} className="flex flex-wrap gap-2">
      <Link
        href={INVOICES_PATH}
        className={buttonVariants({ variant: variant(!active), size: "sm" })}
      >
        {t("filter.all")}
      </Link>
      {INVOICE_STATUSES.map((status) => (
        <Link
          key={status}
          href={{ pathname: INVOICES_PATH, query: { status } }}
          className={buttonVariants({
            variant: variant(active === status),
            size: "sm",
          })}
        >
          {t(`status.${status}`)}
        </Link>
      ))}
    </nav>
  )
}
