import { createServer } from "node:http"
import type { AddressInfo } from "node:net"

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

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

const realFetch = globalThis.fetch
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

describe("timeout", () => {
  const timeoutMs = 300
  // /silent never answers; /stalled/<status> sends headers and half a body; /slow finishes after the timeout.
  const server = createServer((req, res) => {
    if (req.url === "/silent") return
    res.writeHead(Number(req.url?.split("/")[2] ?? 200))
    res.write("first ")
    if (req.url === "/slow") setTimeout(() => res.end("last"), timeoutMs * 2)
  })

  beforeAll(
    () => new Promise<void>((done) => void server.listen(0, "127.0.0.1", done))
  )
  afterAll(() => {
    server.closeAllConnections()
    server.close()
  })
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const { port } = server.address() as AddressInfo
    fetchMock.mockImplementation((url: URL, init: RequestInit) =>
      realFetch(`http://127.0.0.1:${port}${url.pathname}`, init)
    )
  })

  it("lets a streamed body outlive it", async () => {
    const res = await apiResponse("/slow", { timeoutMs })
    await expect(res.text()).resolves.toBe("first last")
  })

  it("still applies when the caller passes a signal", async () => {
    const { signal } = new AbortController()
    await expect(
      apiResponse("/silent", { timeoutMs, signal })
    ).rejects.toMatchObject({ status: 503 })
  })

  it("leaves the caller's signal able to cancel the stream", async () => {
    const caller = new AbortController()
    const res = await apiResponse("/stalled/200", {
      timeoutMs,
      signal: caller.signal,
    })
    caller.abort()
    await expect(res.text()).rejects.toThrow()
  })

  it.each(["/silent", "/stalled/200"])(
    "does not log a caller's cancel of %s as an outage",
    async (path) => {
      await expect(
        apiFetch(path, { signal: AbortSignal.timeout(100) })
      ).rejects.toMatchObject({ status: 503 })
      expect(console.error).not.toHaveBeenCalled()
    }
  )

  it("covers the whole body in apiFetch, as an ApiError", async () => {
    const error = await apiFetch("/stalled/200", { timeoutMs }).catch(
      (e: unknown) => e
    )
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 503 })
  })

  it("covers the body of a failed response", async () => {
    await expect(
      apiResponse("/stalled/500", { timeoutMs })
    ).rejects.toMatchObject({ status: 500 })
  })
})
