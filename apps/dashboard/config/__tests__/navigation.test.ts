import { describe, expect, it } from "vitest"

import { can } from "../permissions"
import { isProtectedPath } from "../routes"

describe("permissions", () => {
  it("grants write to member and admin, read only to viewer", () => {
    expect(can(["viewer"], "invoices:read")).toBe(true)
    expect(can(["viewer"], "invoices:write")).toBe(false)
    expect(can(["member"], "invoices:write")).toBe(true)
    expect(can(["admin"], "invoices:write")).toBe(true)
  })
})

describe("isProtectedPath", () => {
  it("protects the home page, not sign-in", () => {
    expect(isProtectedPath("/")).toBe(true)
    expect(isProtectedPath("/sign-in")).toBe(false)
  })
})
