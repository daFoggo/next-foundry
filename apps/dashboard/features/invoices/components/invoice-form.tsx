"use client"

import { useTranslations } from "next-intl"
import { useActionState } from "react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import type { ActionFailure } from "@/lib/action-result"

import { CURRENCIES } from "../schemas"

type Props = {
  action: (
    previous: ActionFailure | undefined,
    formData: FormData
  ) => Promise<ActionFailure | undefined>
}

const ERRORS = ["invalid", "duplicate", "rejected"] as const
const isKnown = (code: string): code is (typeof ERRORS)[number] =>
  (ERRORS as readonly string[]).includes(code)

export function InvoiceForm({ action }: Props) {
  const t = useTranslations("invoices.form")
  const [state, formAction, pending] = useActionState(action, undefined)

  return (
    <form action={formAction} className="grid max-w-md gap-4">
      <div className="grid gap-2">
        <Label htmlFor="number">{t("number")}</Label>
        <Input id="number" name="number" required maxLength={40} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="customer">{t("customer")}</Label>
        <Input id="customer" name="customer" required maxLength={120} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="amount">{t("amount")}</Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="currency">{t("currency")}</Label>
          <select
            id="currency"
            name="currency"
            defaultValue="USD"
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>
      {state && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${isKnown(state.error) ? state.error : "rejected"}`)}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {t("submit")}
      </Button>
    </form>
  )
}
