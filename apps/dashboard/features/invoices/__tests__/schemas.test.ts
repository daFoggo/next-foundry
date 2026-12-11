import { describe, expect, it } from "vitest"

import { InvoiceSchema, parseCreateForm, parseStatusFilter } from "../schemas"

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}

describe("parseCreateForm", () => {
  it("turns a decimal amount into whole cents", () => {
    const result = parseCreateForm(
      form({
        number: " INV-1 ",
        customer: "Acme",
        amount: "19.99",
        currency: "USD",
      })
    )
    expect(result.success && result.data).toEqual({
      number: "INV-1",
      customer: "Acme",
      amountCents: 1999,
      currency: "USD",
    })
  })

  it.each([
    { amount: "0" },
    { amount: "abc" },
    { amount: "" },
    { currency: "XXX" },
    { number: "  " },
  ])("rejects %o", (override) => {
    const base = {
      number: "INV-1",
      customer: "Acme",
      amount: "5",
      currency: "USD",
    }
    expect(parseCreateForm(form({ ...base, ...override })).success).toBe(false)
  })
})

describe("parseStatusFilter", () => {
  it("accepts a known status and drops everything else", () => {
    expect(parseStatusFilter("paid")).toBe("paid")
    expect(parseStatusFilter("nope")).toBeUndefined()
    expect(parseStatusFilter(undefined)).toBeUndefined()
  })
})

describe("InvoiceSchema", () => {
  it("rejects a record with an unknown status", () => {
    expect(
      InvoiceSchema.safeParse({
        id: "1",
        number: "A",
        customer: "B",
        amountCents: 1,
        currency: "USD",
        status: "lost",
        issuedAt: "2026-01-01",
      }).success
    ).toBe(false)
  })
})
