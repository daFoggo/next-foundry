import type { NextRequest } from "next/server"

import {
  CreateInvoiceSchema,
  parseStatusFilter,
} from "@/features/invoices/schemas"
import { fetchInvoices, postInvoice } from "@/features/invoices/server"
import { requireApiPermission } from "@/lib/dal"
import { jsonError, respondError } from "@/lib/respond"

/** Failures answer in JSON (`onUnauthorized: "throw"`): a `fetch()` cannot follow a redirect to a page. */
export async function GET(request: NextRequest) {
  const auth = await requireApiPermission("invoices:read")
  if (auth instanceof Response) return auth
  try {
    const status = parseStatusFilter(request.nextUrl.searchParams.get("status"))
    return Response.json(
      await fetchInvoices(auth.accessToken, { status, onUnauthorized: "throw" })
    )
  } catch (error) {
    return respondError(error)
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission("invoices:write")
  if (auth instanceof Response) return auth
  const input = CreateInvoiceSchema.safeParse(
    await request.json().catch(() => undefined)
  )
  if (!input.success) return jsonError(400, "invalid", "Invalid invoice")
  try {
    const invoice = await postInvoice(auth.accessToken, input.data, {
      onUnauthorized: "throw",
    })
    return Response.json(invoice, { status: 201 })
  } catch (error) {
    return respondError(error)
  }
}
