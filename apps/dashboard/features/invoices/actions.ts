"use server"

import { getLocale } from "next-intl/server"
import { refresh } from "next/cache"

import { INVOICES_PATH } from "@/config/routes"
import { redirect } from "@/i18n/navigation"
import type { ActionFailure } from "@/lib/action-result"
import { requirePermission } from "@/lib/dal"
import { errorCode, isExpectedDataError } from "@/lib/errors"

import { parseCreateForm } from "./schemas"
import { postInvoice } from "./server"

/** Stable codes the form words in `messages/<locale>/invoices.json` (`form.errors`). */
export async function createInvoiceAction(
  _previous: ActionFailure | undefined,
  formData: FormData
): Promise<ActionFailure | undefined> {
  // A Server Action is a public endpoint: authorize before anything else.
  const session = await requirePermission("invoices:write")
  const parsed = parseCreateForm(formData)
  if (!parsed.success) return { ok: false, error: "invalid" }

  try {
    await postInvoice(session.accessToken, parsed.data)
  } catch (error) {
    if (!isExpectedDataError(error)) throw error
    return {
      ok: false,
      error: errorCode(error) === "duplicate_number" ? "duplicate" : "rejected",
    }
  }
  refresh()
  return redirect({ href: INVOICES_PATH, locale: await getLocale() })
}
