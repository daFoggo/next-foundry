import { describe, expect, it } from "vitest"

import { apiUrl } from "../url"

describe("apiUrl", () => {
  it("keeps the base path", () => {
    expect(apiUrl("https://h/api/v1", "/invoices").href).toBe(
      "https://h/api/v1/invoices"
    )
    expect(apiUrl("https://h/api/v1/", "invoices?x=1").href).toBe(
      "https://h/api/v1/invoices?x=1"
    )
  })
})
