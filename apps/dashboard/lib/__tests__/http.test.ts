import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ApiError } from "../errors"

vi.mock("next/cache", () => ({ io: async () => {} }))
const headerList = vi.hoisted(() => ({ has: vi.fn(() => false) }))
vi.mock("next/headers", () => ({ headers: async () => headerList }))
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))
vi.mock("next-intl/server", () => ({ getLocale: async () => "en" }))
vi.mock("@/i18n/navigation", () => ({
  getPathname: ({ href, locale }: { href: string; locale: string }) =>
    `/${locale}${href}`,
}))
const signOut = vi.hoisted(() => vi.fn(async () => {}))
vi.mock("../auth", () => ({ getAuthProvider: async () => ({ signOut }) }))
vi.mock("../dal", () => ({
  sessionExpiredPath: async () => "/auth/expired?locale=en",
}))

import { apiFetch, apiResponse } from "../http"

const fetchMock = vi.fn()
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => {
  fetchMock.mockReset()
  headerList.has.mockReturnValue(false)
  signOut.mockClear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("apiFetch", () => {
  it("sends the bearer token to the joined URL and parses the JSON", async () => {
    fetchMock.mockResolvedValue(json({ ok: 1 }))
    await expect(apiFetch("/invoices", { token: "t0k" })).resolves.toEqual({
      ok: 1,
    })
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe("http://localhost:4010/invoices")
    expect(init.headers).toMatchObject({
      Accept: "application/json",
      Authorization: "Bearer t0k",
    })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it("resolves undefined for 204 and for an empty body", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await expect(apiFetch("/x")).resolves.toBeUndefined()
    fetchMock.mockResolvedValueOnce(new Response("", { status: 200 }))
    await expect(apiFetch("/x")).resolves.toBeUndefined()
  })

  it("throws ApiError carrying the detail and body", async () => {
    fetchMock.mockResolvedValue(
      json({ detail: "Number taken", code: "dup" }, 409)
    )
    const error = await apiFetch("/x").catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 409,
      message: "Number taken",
      body: { code: "dup" },
    })
  })

  it("falls back to the status when the error body is not JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 502 }))
    await expect(apiFetch("/x")).rejects.toMatchObject({
      status: 502,
      message: "Request failed with status 502",
    })
  })

  it("logs the address server-side and throws a generic 503 when unreachable", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    fetchMock.mockRejectedValue(new TypeError("fetch failed"))
    const error = await apiFetch("/x").catch((e: unknown) => e)
    expect(error).toMatchObject({
      status: 503,
      message: "Backend service unavailable",
    })
    expect((error as Error).message).not.toContain("localhost")
    expect(String(log.mock.calls[0]?.[0])).toContain("localhost:4010")
  })

  it("throws a 502 for a body that is not JSON", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    fetchMock.mockResolvedValue(new Response("<html>", { status: 200 }))
    await expect(apiFetch("/x")).rejects.toMatchObject({ status: 502 })
  })
})

describe("onUnauthorized", () => {
  it("redirects a page to the expired route by default", async () => {
    fetchMock.mockResolvedValue(json({}, 401))
    await expect(apiResponse("/x", { token: "t" })).rejects.toThrow(
      "redirect:/auth/expired?locale=en"
    )
  })

  it("signs out inside a Server Action and goes to sign-in", async () => {
    headerList.has.mockReturnValue(true)
    fetchMock.mockResolvedValue(json({}, 401))
    await expect(apiResponse("/x", { token: "t" })).rejects.toThrow(
      "redirect:/en/sign-in"
    )
    expect(signOut).toHaveBeenCalledOnce()
  })

  it("throws ApiError(401) with 'throw', for Route Handlers", async () => {
    fetchMock.mockResolvedValue(json({}, 401))
    await expect(
      apiResponse("/x", { token: "t", onUnauthorized: "throw" })
    ).rejects.toMatchObject({ status: 401 })
  })
})
