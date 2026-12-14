import { beforeEach, describe, expect, it, vi } from "vitest"

const apiFetch = vi.hoisted(() => vi.fn())
vi.mock("@/lib/http", () => ({ apiFetch }))

import { fetchInvoices } from "../server"

const invoice = {
  id: "1",
  number: "INV-1",
  customer: "Acme",
  amountCents: 1000,
  currency: "USD",
  status: "draft",
  issuedAt: "2026-01-01T00:00:00Z",
}

beforeEach(() => apiFetch.mockReset())

describe("fetchInvoices", () => {
  it("passes the token and the status filter, and parses the rows", async () => {
    apiFetch.mockResolvedValue([invoice])
    await expect(fetchInvoices("tok", { status: "paid" })).resolves.toEqual([
      invoice,
    ])
    expect(apiFetch).toHaveBeenCalledWith("/invoices?status=paid", {
      token: "tok",
    })
  })

  it("forwards onUnauthorized for Route Handlers", async () => {
    apiFetch.mockResolvedValue([])
    await fetchInvoices("tok", { onUnauthorized: "throw" })
    expect(apiFetch).toHaveBeenCalledWith("/invoices", {
      token: "tok",
      onUnauthorized: "throw",
    })
  })

  it("throws on a response that breaks the schema instead of returning rows", async () => {
    apiFetch.mockResolvedValue([{ id: 1 }])
    await expect(fetchInvoices("tok")).rejects.toThrow()
  })
})
