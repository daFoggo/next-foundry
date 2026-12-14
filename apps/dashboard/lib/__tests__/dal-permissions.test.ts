import { beforeEach, describe, expect, it, vi } from "vitest"

const session = vi.hoisted(() => ({
  current: null as null | { roles: string[] },
}))
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }))
vi.mock("next-intl/server", () => ({ getLocale: async () => "en" }))
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
  forbidden: () => {
    throw new Error("forbidden")
  },
}))
vi.mock("../auth", () => ({
  getAuthProvider: async () => ({
    getSession: async () => session.current,
    verifySessionFresh: async () => session.current,
  }),
}))

import { requirePermission, verifySession } from "../dal"

beforeEach(() => {
  session.current = null
})

describe("requirePermission", () => {
  it("redirects to the expired route without a session", async () => {
    await expect(requirePermission("invoices:read")).rejects.toThrow(
      "redirect:/auth/expired?locale=en"
    )
  })

  it("returns the session when a role grants the permission", async () => {
    session.current = { roles: ["viewer"] }
    await expect(requirePermission("invoices:read")).resolves.toBe(
      session.current
    )
  })

  it("is forbidden when no role grants it", async () => {
    session.current = { roles: ["viewer"] }
    await expect(requirePermission("invoices:write")).rejects.toThrow(
      "forbidden"
    )
  })
})

describe("verifySession", () => {
  it("returns the session", async () => {
    session.current = { roles: [] }
    await expect(verifySession()).resolves.toBe(session.current)
  })
})
