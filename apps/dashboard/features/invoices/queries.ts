import "server-only"

import { cache } from "react"

import { requirePermission } from "@/lib/dal"

import type { InvoiceStatus } from "./schemas"
import { fetchInvoices } from "./server"

/** Authorized read. Fresh on every request; `cache` only joins callers within one render. */
export const getInvoices = cache(async (status?: InvoiceStatus) => {
  const session = await requirePermission("invoices:read")
  return fetchInvoices(session.accessToken, { status })
})
