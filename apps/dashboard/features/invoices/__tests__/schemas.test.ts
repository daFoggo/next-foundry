import { describe, expect, it } from "vitest"

import {
  InvoiceSchema,
  CreateInvoiceSchema,
  parseStatusFilter,
} from "../schemas"

it("rejects invalid invoice amounts and currencies", () => {
  const data = {
    number: "INV-1",
    customer: "Acme",
    currency: "USD",
    amountCents: 100,
  }
  expect(CreateInvoiceSchema.safeParse(data).success).toBe(true)
  for (const fields of [
    { amountCents: 0 },
    { amountCents: 1.5 },
    { currency: "XXX" },
    { number: " " },
  ])
    expect(CreateInvoiceSchema.safeParse({ ...data, ...fields }).success).toBe(
      false
    )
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
