import { NextRequest } from "next/server"
import { beforeEach, expect, it, vi } from "vitest"

import { POST } from "../route"

const { apiFetch, getSession } = vi.hoisted(() => ({
  apiFetch: vi.fn(),
  getSession: vi.fn(),
}))
vi.mock("@/lib/http", () => ({ apiFetch }))
vi.mock("@/lib/auth", () => ({ getAuthProvider: async () => ({ getSession }) }))
vi.mock("next/cache", () => ({ cacheLife: () => {} }))

const input = {
  number: "INV-1",
  customer: "Acme",
  amountCents: 1000,
  currency: "USD",
}

function submit(role: string, body: unknown) {
  getSession.mockResolvedValue({ roles: [role], accessToken: "tok" })
  return POST(
    new NextRequest("http://localhost/api/invoices", {
      method: "POST",
      body: JSON.stringify(body),
    })
  )
}

beforeEach(() => apiFetch.mockReset())

it("refuses a viewer before sending a valid invoice to the backend", async () => {
  const response = await submit("viewer", input)
  expect(response.status).toBe(403)
  expect(await response.json()).toMatchObject({ code: "forbidden" })
  expect(apiFetch).not.toHaveBeenCalled()
})

it("rejects invalid input from a writer without creating an invoice", async () => {
  const response = await submit("member", { ...input, amountCents: 0 })
  expect(response.status).toBe(400)
  expect(apiFetch).not.toHaveBeenCalled()
})

it("sends only caller-controlled fields and returns the created invoice", async () => {
  const invoice = {
    ...input,
    id: "1",
    status: "draft",
    issuedAt: "2026-01-01T00:00:00Z",
  }
  apiFetch.mockResolvedValue({ ...invoice, internal: true })
  const response = await submit("member", {
    ...input,
    id: "ignored",
    status: "paid",
  })
  expect(response.status).toBe(201)
  expect(await response.json()).toEqual(invoice)
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith("/invoices", {
    method: "POST",
    token: "tok",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    onUnauthorized: "throw",
  })
})
