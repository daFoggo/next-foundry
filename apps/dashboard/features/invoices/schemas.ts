import { z } from "zod"

export const INVOICE_STATUSES = ["draft", "sent", "paid", "void"] as const

export const InvoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  customer: z.string(),
  amountCents: z.number().int(),
  currency: z.string(),
  status: z.enum(INVOICE_STATUSES),
  issuedAt: z.string(),
})

export const InvoicesSchema = z.array(InvoiceSchema)

export type Invoice = z.infer<typeof InvoiceSchema>
export type InvoiceStatus = Invoice["status"]

export const CURRENCIES = ["USD", "EUR", "VND"] as const

/** What the caller may set. The backend assigns `id`, `status` and `issuedAt`. */
export const CreateInvoiceSchema = z.object({
  number: z.string().trim().min(1).max(40),
  customer: z.string().trim().min(1).max(120),
  amountCents: z.number().int().positive(),
  currency: z.enum(CURRENCIES),
})

export type CreateInvoiceInput = z.infer<typeof CreateInvoiceSchema>

/** `?status=` of the list: anything but a known status means "all". */
export function parseStatusFilter(value: unknown): InvoiceStatus | undefined {
  const parsed = InvoiceSchema.shape.status.safeParse(value)
  return parsed.success ? parsed.data : undefined
}

/** The form posts a decimal amount; money is whole cents everywhere else. */
export function parseCreateForm(formData: FormData) {
  const amount = Number(formData.get("amount"))
  return CreateInvoiceSchema.safeParse({
    number: formData.get("number"),
    customer: formData.get("customer"),
    amountCents: Number.isFinite(amount)
      ? Math.round(amount * 100)
      : Number.NaN,
    currency: formData.get("currency"),
  })
}
