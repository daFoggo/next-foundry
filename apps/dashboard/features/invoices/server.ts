import "server-only"

import { apiFetch } from "@/lib/http"

import {
  InvoiceSchema,
  InvoicesSchema,
  type CreateInvoiceInput,
  type InvoiceStatus,
} from "./schemas"

/** `throw` for Route Handlers under `/api` (they answer in JSON); pages and actions redirect. */
type Options = { onUnauthorized?: "redirect" | "throw" }

/** A failed request throws: an outage must not look like an empty list. */
export async function fetchInvoices(
  token: string,
  { status, ...options }: Options & { status?: InvoiceStatus } = {}
) {
  const query = status ? `?${new URLSearchParams({ status })}` : ""
  return InvoicesSchema.parse(
    await apiFetch(`/invoices${query}`, { token, ...options })
  )
}

export async function postInvoice(
  token: string,
  input: CreateInvoiceInput,
  options: Options = {}
) {
  return InvoiceSchema.parse(
    await apiFetch("/invoices", {
      method: "POST",
      token,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      ...options,
    })
  )
}
