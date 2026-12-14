import { NextRequest, NextResponse } from "next/server"
import { describe, expect, it, vi } from "vitest"

import { CHUNK_SIZE } from "../cookies"
import type { Engine } from "../engine"
import { TokenError } from "../errors"
import { refreshWithEngine as updateSession } from "../proxy"
import type { TokenSet, VerifiedClaims } from "../types"

const now = () => Math.floor(Date.now() / 1000)
const claims = (exp: number): VerifiedClaims => ({
  userId: "u",
  name: null,
  email: null,
  roles: [],
  exp,
})

function engine(parts: {
  verify?: (t: string) => VerifiedClaims | null
  refresh?: () => Promise<TokenSet>
}): Engine {
  return {
    id: "test",
    capabilities: {
      redirect: false,
      password: false,
      device: false,
      service: false,
    },
    verify: async (token) => parts.verify?.(token) ?? null,
    refresh:
      parts.refresh ??
      (async () => {
        throw new Error("unset")
      }),
    logout: async () => {},
  }
}

const request = (cookies: Record<string, string>) =>
  new NextRequest("http://localhost/dashboard", {
    headers: {
      cookie: Object.entries(cookies)
        .map(([k, v]) => `${k}=${v}`)
        .join("; "),
    },
  })
const OPTIONS = { cookieName: "app" }
const names = (r: {
  response: { cookies: { getAll(): { name: string }[] } }
}) => r.response.cookies.getAll().map((c) => c.name)

describe("updateSession", () => {
  it("does nothing without tokens", async () => {
    const result = await updateSession(request({}), OPTIONS, engine({}))
    expect(result.isAuthenticated).toBe(false)
    expect(names(result)).toEqual([])
  })

  it("accepts a token with time left without refreshing", async () => {
    const refresh = vi.fn()
    const result = await updateSession(
      request({ "app.access": "a", "app.refresh": "r" }),
      OPTIONS,
      engine({ verify: () => claims(now() + 300), refresh })
    )
    expect(result.isAuthenticated).toBe(true)
    expect(refresh).not.toHaveBeenCalled()
  })

  it("refreshes an expiring token and sets the rotated cookies", async () => {
    const req = request({ "app.access": "old", "app.refresh": "r" })
    const result = await updateSession(
      req,
      OPTIONS,
      engine({
        verify: (t) => (t === "new" ? claims(now() + 300) : claims(now() + 10)),
        refresh: async () => ({
          access_token: "new",
          refresh_token: "r2",
          expires_in: 300,
        }),
      })
    )
    expect(result.isAuthenticated).toBe(true)
    for (const cookies of [req.cookies, result.response.cookies]) {
      expect(cookies.get("app.access")?.value).toBe("new")
      expect(cookies.get("app.refresh")?.value).toBe("r2")
    }
    expect(result.response.headers.get("cache-control")).toBe(
      "private, no-store"
    )
  })

  it("stores a token too big for one cookie in chunks and drops the old whole cookie", async () => {
    const big = "t".repeat(CHUNK_SIZE + 50)
    const result = await updateSession(
      request({ "app.access": "old", "app.refresh": "r" }),
      OPTIONS,
      engine({
        verify: (t) => (t === big ? claims(now() + 300) : claims(now() + 10)),
        refresh: async () => ({
          access_token: big,
          refresh_token: "r2",
          expires_in: 300,
        }),
      })
    )
    expect(result.isAuthenticated).toBe(true)
    const set = result.response.cookies.getAll().filter((c) => c.value)
    expect(set.map((c) => c.name).toSorted()).toEqual([
      "app.access.0",
      "app.access.1",
      "app.refresh",
    ])
    expect(
      set
        .filter((c) => c.name.startsWith("app.access"))
        .map((c) => c.value)
        .join("")
    ).toBe(big)
    // The old whole cookie is cleared, or the browser would keep sending both.
    expect(
      result.response.cookies.getAll().find((c) => c.name === "app.access")
        ?.value
    ).toBe("")
  })

  it("keeps the cookies and a still-valid token during an outage", async () => {
    const result = await updateSession(
      request({ "app.access": "a", "app.refresh": "r" }),
      OPTIONS,
      engine({
        verify: () => claims(now() + 30),
        refresh: async () => {
          throw new TypeError("fetch failed")
        },
      })
    )
    expect(result.isAuthenticated).toBe(true)
    expect(names(result)).toEqual([])
  })

  it("treats a 5xx like an outage and signs out only on invalid_grant", async () => {
    const down = await updateSession(
      request({ "app.refresh": "r" }),
      OPTIONS,
      engine({
        refresh: async () => {
          throw new TokenError(503, "down")
        },
      })
    )
    expect(down.isAuthenticated).toBe(false)
    expect(names(down)).toEqual([])

    const wrongSecret = await updateSession(
      request({ "app.refresh": "r" }),
      OPTIONS,
      engine({
        refresh: async () => {
          throw new TokenError(401, "bad", "invalid_client")
        },
      })
    )
    expect(names(wrongSecret)).toEqual([])

    const revoked = await updateSession(
      request({ "app.access": "a", "app.refresh": "r" }),
      OPTIONS,
      engine({
        refresh: async () => {
          throw new TokenError(400, "gone", "invalid_grant")
        },
      })
    )
    expect(revoked.isAuthenticated).toBe(false)
    expect(names(revoked).toSorted()).toEqual([
      "app.access",
      "app.id",
      "app.refresh",
    ])
  })

  it("keeps the rotated cookies when the new token cannot be verified", async () => {
    const result = await updateSession(
      request({ "app.refresh": "r" }),
      OPTIONS,
      engine({
        refresh: async () => ({
          access_token: "n",
          refresh_token: "r2",
          expires_in: 300,
        }),
      })
    )
    expect(result.isAuthenticated).toBe(false)
    expect(result.response.cookies.get("app.refresh")?.value).toBe("r2")
  })
})

describe("a custom backend", () => {
  it("handles the proxy step itself", async () => {
    const { updateSession: route } = await import("../proxy")
    const result = { response: NextResponse.next(), isAuthenticated: true }
    const customStep = vi.fn(async () => result)
    const req = request({})
    const out = await route(req, OPTIONS, {
      backend: {
        custom: {
          id: "x",
          getProvider: async () => ({}) as never,
          updateSession: customStep,
        },
      },
    } as never)
    expect(out).toBe(result)
    expect(customStep).toHaveBeenCalledWith(req, OPTIONS)
  })
})
