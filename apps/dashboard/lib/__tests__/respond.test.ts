import { describe, expect, it, vi } from "vitest"

import { ApiError } from "../errors"
import { respondError } from "../respond"

describe("respondError", () => {
  it("maps 401 and 403 to JSON with their status", async () => {
    const unauthorized = respondError(new ApiError(401, "token expired"))
    expect(unauthorized.status).toBe(401)
    await expect(unauthorized.json()).resolves.toEqual({
      code: "unauthorized",
      detail: "Session expired",
    })
    const forbidden = respondError(new ApiError(403, "private detail"))
    expect(forbidden.status).toBe(403)
    await expect(forbidden.json()).resolves.toEqual({
      code: "forbidden",
      detail: "Forbidden",
    })
  })

  it("passes a backend 4xx message on", async () => {
    const res = respondError(new ApiError(422, "number is required"))
    expect(res.status).toBe(422)
    await expect(res.json()).resolves.toMatchObject({
      detail: "number is required",
    })
  })

  it("hides unexpected failures behind a generic 500", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const res = respondError(new ApiError(503, "http://10.0.0.5 down"))
    expect(res.status).toBe(500)
    expect(JSON.stringify(await res.json())).not.toContain("10.0.0.5")
    spy.mockRestore()
  })
})
