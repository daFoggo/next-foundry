import { describe, expect, it } from "vitest"

import { formatDate, formatMoney } from "../format"

describe("formatMoney", () => {
  it("formats cents with the locale and the invoice currency", () => {
    expect(formatMoney("en", 123_456, "USD")).toBe("$1,234.56")
    expect(formatMoney("vi", 1_000_000, "VND")).toContain("₫")
  })
})

describe("formatDate", () => {
  it("is stable across the time zone of the machine", () => {
    expect(formatDate("en", "2026-12-31T23:30:00Z")).toBe("Dec 31, 2026")
    expect(formatDate("vi", "2026-12-31T23:30:00Z")).toContain("2026")
  })
})
