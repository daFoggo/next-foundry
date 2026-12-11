import { describe, expect, it } from "vitest"

import { definePermissions } from "../permissions"

const access = definePermissions({
  admin: ["invoices:read", "invoices:write", "members:manage"],
  member: ["invoices:read"],
})

describe("definePermissions", () => {
  it("unions the permissions of every held role", () => {
    expect(access.can(["member"], "invoices:read")).toBe(true)
    expect(access.can(["member"], "invoices:write")).toBe(false)
    expect(access.can(["member", "admin"], "members:manage")).toBe(true)
  })

  it("grants nothing for an unknown role or none, including inherited keys", () => {
    expect(access.can([], "invoices:read")).toBe(false)
    expect(access.can(["superuser"], "invoices:read")).toBe(false)
    expect(access.can(["toString", "__proto__"], "invoices:read")).toBe(false)
  })
})
