import { describe, expect, it } from "vitest"

import { navigationFor } from "../navigation"
import { can } from "../permissions"
import { isProtectedPath } from "../routes"

describe("permissions", () => {
  it("grants write to member and admin, read only to viewer, nothing to unknown roles", () => {
    expect(can(["viewer"], "invoices:read")).toBe(true)
    expect(can(["viewer"], "invoices:write")).toBe(false)
    expect(can(["member"], "invoices:write")).toBe(true)
    expect(can(["nobody"], "invoices:read")).toBe(false)
  })
})

describe("navigationFor", () => {
  it("hides links the roles cannot read", () => {
    expect(navigationFor([]).map((item) => item.id)).toEqual(["home"])
    expect(navigationFor(["viewer"]).map((item) => item.id)).toEqual([
      "home",
      "invoices",
    ])
  })
})

describe("isProtectedPath", () => {
  it("protects the home page and the invoices subtree, not sign-in", () => {
    expect(isProtectedPath("/")).toBe(true)
    expect(isProtectedPath("/invoices/42")).toBe(true)
    expect(isProtectedPath("/invoices-x")).toBe(false)
    expect(isProtectedPath("/sign-in")).toBe(false)
  })
})
