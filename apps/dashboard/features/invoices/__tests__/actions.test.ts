import { beforeEach, describe, expect, it, vi } from "vitest"

import { ApiError } from "@/lib/errors"

const requirePermission = vi.hoisted(() => vi.fn())
const postInvoice = vi.hoisted(() => vi.fn())
const redirect = vi.hoisted(() => vi.fn())
vi.mock("@/lib/dal", () => ({ requirePermission }))
vi.mock("../server", () => ({ postInvoice }))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
vi.mock("next-intl/server", () => ({ getLocale: async () => "en" }))
vi.mock("@/i18n/navigation", () => ({ redirect }))

import { createInvoiceAction } from "../actions"

const form = (amount = "10") => {
  const data = new FormData()
  data.set("number", "INV-1")
  data.set("customer", "Acme")
  data.set("amount", amount)
  data.set("currency", "USD")
  return data
}

beforeEach(() => {
  requirePermission.mockReset().mockResolvedValue({ accessToken: "tok" })
  postInvoice.mockReset()
  redirect.mockReset()
})

describe("createInvoiceAction", () => {
  it("checks invoices:write before it reads the form", async () => {
    requirePermission.mockRejectedValue(new Error("forbidden"))
    await expect(createInvoiceAction(undefined, form())).rejects.toThrow(
      "forbidden"
    )
    expect(requirePermission).toHaveBeenCalledWith("invoices:write")
    expect(postInvoice).not.toHaveBeenCalled()
  })

  it("returns invalid for bad input without calling the backend", async () => {
    await expect(createInvoiceAction(undefined, form("0"))).resolves.toEqual({
      ok: false,
      error: "invalid",
    })
    expect(postInvoice).not.toHaveBeenCalled()
  })

  it("maps an expected backend refusal to a code", async () => {
    postInvoice.mockRejectedValue(
      new ApiError(409, "dup", { code: "duplicate_number" })
    )
    await expect(createInvoiceAction(undefined, form())).resolves.toEqual({
      ok: false,
      error: "duplicate",
    })
  })

  it("rethrows an unexpected failure", async () => {
    postInvoice.mockRejectedValue(new ApiError(503, "down"))
    await expect(createInvoiceAction(undefined, form())).rejects.toThrow("down")
  })

  it("redirects to the list on success", async () => {
    postInvoice.mockResolvedValue({})
    await createInvoiceAction(undefined, form())
    expect(postInvoice).toHaveBeenCalledWith("tok", {
      number: "INV-1",
      customer: "Acme",
      amountCents: 1000,
      currency: "USD",
    })
    expect(redirect).toHaveBeenCalledWith({ href: "/invoices", locale: "en" })
  })
})
