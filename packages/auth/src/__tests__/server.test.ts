import { beforeEach, describe, expect, it, vi } from "vitest"

import { CHUNK_SIZE } from "../cookies"
import type { Engine } from "../engine"
import { AuthError, isExpectedAuthError } from "../errors"
import type { TokenSet, VerifiedClaims } from "../types"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ io: async () => {} }))

const jar = vi.hoisted(() => ({ map: new Map<string, string>() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.map.has(name) ? { name, value: jar.map.get(name) } : undefined,
    set: (name: string, value: string) => void jar.map.set(name, value),
    delete: (name: string) => void jar.map.delete(name),
    getAll: () => [...jar.map].map(([name, value]) => ({ name, value })),
  }),
}))

const { createProvider } = await import("../server")

const good: VerifiedClaims = {
  userId: "u1",
  name: "Ann",
  email: "a@b.c",
  picture: "https://example.org/ann.jpg",
  roles: ["admin"],
  exp: 9e9,
}
const tokens: TokenSet = {
  access_token: "acc",
  refresh_token: "ref",
  id_token: "idt",
  expires_in: 300,
}

function engine(extra: Partial<Engine> = {}): Engine {
  return {
    id: "test",
    capabilities: {
      redirect: true,
      password: true,
      device: false,
      service: false,
    },
    verify: async (t) => (t === "acc" ? good : null),
    refresh: async () => tokens,
    logout: vi.fn(async () => {}),
    authorizationUrl: async ({ state }) =>
      `http://idp.test/auth?state=${state}`,
    exchangeCode: async () => tokens,
    password: async (u, p) => {
      if (p !== "right")
        throw new AuthError("Invalid credentials", {
          expected: true,
          status: 401,
        })
      return tokens
    },
    ...extra,
  }
}
const OPTIONS = { cookieName: "app" }

beforeEach(() => jar.map.clear())

describe("session cookies", () => {
  it("reads a verified session with its roles and none without a valid token", async () => {
    const provider = createProvider(engine(), OPTIONS)
    expect(await provider.getSession()).toBeNull()
    jar.map.set("app.access", "bad")
    expect(await provider.getSession()).toBeNull()
    jar.map.set("app.access", "acc")
    expect(await provider.getSession()).toEqual({
      userId: "u1",
      accessToken: "acc",
      name: "Ann",
      email: "a@b.c",
      picture: good.picture,
      roles: ["admin"],
    })
  })

  it("signs in with a password and stores all three cookies; wrong credentials are expected errors", async () => {
    const provider = createProvider(engine(), OPTIONS)
    const error = await provider
      .signInWithPassword("ann", "wrong")
      .catch((e) => e)
    expect(isExpectedAuthError(error)).toBe(true)
    expect(jar.map.size).toBe(0)
    await provider.signInWithPassword("ann", "right")
    expect([...jar.map.keys()].toSorted()).toEqual([
      "app.access",
      "app.id",
      "app.refresh",
    ])
  })

  it("signs in with a token too big for one cookie, reads it back and signs out clean", async () => {
    const big = "b".repeat(CHUNK_SIZE * 2)
    const provider = createProvider(
      engine({ verify: async (t) => (t === big ? good : null) }),
      OPTIONS
    )
    await provider.signInWithTokens({ ...tokens, access_token: big })
    expect(
      [...jar.map.keys()].filter((k) => k.startsWith("app.access"))
    ).toEqual(["app.access.0", "app.access.1"])
    expect((await provider.getSession())?.accessToken).toBe(big)
    await provider.signOut()
    expect(jar.map.size).toBe(0)
  })

  it("rejects tokens that fail verification before writing any cookie", async () => {
    const provider = createProvider(
      engine({ verify: async () => null }),
      OPTIONS
    )
    await expect(provider.signInWithTokens(tokens)).rejects.toThrow(AuthError)
    expect(jar.map.size).toBe(0)
  })
})

describe("redirect flow", () => {
  it("rejects an opaque access token from the redirect flow with a clear expected error", async () => {
    const provider = createProvider(
      engine({
        exchangeCode: async () => ({ ...tokens, access_token: "opaque" }),
      }),
      OPTIONS
    )
    const url = await provider.oauth.start("http://app.test/auth/callback")
    const state = new URL(url).searchParams.get("state")
    const error = await provider.oauth.exchangeCode("c", state).catch((e) => e)
    expect(isExpectedAuthError(error)).toBe(true)
    expect(String(error.message)).toContain("not a JWT")
    expect([...jar.map.keys()].some((k) => k.startsWith("app.access"))).toBe(
      false
    )
  })

  it("keeps one PKCE cookie per state and consumes it once", async () => {
    const provider = createProvider(engine(), OPTIONS)
    const a = new URL(
      await provider.oauth.start("http://app/auth/callback")
    ).searchParams.get("state")!
    const b = new URL(
      await provider.oauth.start("http://app/auth/callback")
    ).searchParams.get("state")!
    expect(jar.map.has(`app.pkce.${a}`) && jar.map.has(`app.pkce.${b}`)).toBe(
      true
    )

    await provider.oauth.exchangeCode("code", a)
    expect(jar.map.has(`app.pkce.${a}`)).toBe(false)
    expect(jar.map.get("app.access")).toBe("acc")
    await expect(provider.oauth.exchangeCode("code", a)).rejects.toThrow(/PKCE/)
  })

  it("rejects a missing or malformed state as an expected error", async () => {
    const provider = createProvider(engine(), OPTIONS)
    // A missing cookie would hide a broken state format check.
    const malformed = "bad.state"
    jar.map.set(
      `app.pkce.${malformed}`,
      JSON.stringify({
        state: malformed,
        codeVerifier: "verifier",
        redirectUri: "http://app/auth/callback",
      })
    )
    for (const state of [null, "", malformed]) {
      const error = await provider.oauth
        .exchangeCode("c", state)
        .catch((e) => e)
      expect(isExpectedAuthError(error)).toBe(true)
    }
  })

  it("throws when the provider has no redirect flow", async () => {
    const provider = createProvider(
      engine({ authorizationUrl: undefined }),
      OPTIONS
    )
    await expect(provider.oauth.start("http://app/cb")).rejects.toThrow(
      /does not support/
    )
  })
})

describe("sign out", () => {
  it("clears the token cookies and every leftover PKCE cookie", async () => {
    const e = engine()
    const provider = createProvider(e, OPTIONS)
    for (const k of [
      "app.access",
      "app.refresh",
      "app.id",
      "app.pkce.s1",
      "app.pkce.s2",
      "other",
    ])
      jar.map.set(k, "x")
    await provider.signOut()
    expect([...jar.map.keys()]).toEqual(["other"])
    expect(e.logout).toHaveBeenCalledWith("x")
  })

  it("returns the end-session URL when the provider has one", async () => {
    const provider = createProvider(
      engine({
        endSessionUrl: async (id, to) =>
          `http://idp.test/logout?hint=${id}&to=${to}`,
      }),
      OPTIONS
    )
    jar.map.set("app.id", "idt")
    jar.map.set("app.refresh", "ref")
    expect(await provider.signOut("http://app/")).toBe(
      "http://idp.test/logout?hint=idt&to=http://app/"
    )
    expect(jar.map.size).toBe(0)
  })
})

describe("fresh verification", () => {
  it("asks the provider when it can, else returns the verified session without refreshing", async () => {
    jar.map.set("app.access", "acc")
    jar.map.set("app.refresh", "ref")
    const asks = createProvider(
      engine({ isActive: async () => false }),
      OPTIONS
    )
    expect(await asks.verifySessionFresh()).toBeNull()

    const refresh = vi.fn(async () => tokens)
    const proves = createProvider(engine({ refresh }), OPTIONS)
    expect((await proves.verifySessionFresh())?.userId).toBe("u1")
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe("a custom backend", () => {
  it("is asked for the provider with the app's options", async () => {
    const { getAuthProvider } = await import("../server")
    const provided = { id: "custom" } as never
    const getProvider = vi.fn(async () => provided)
    const out = await getAuthProvider(
      {
        backend: { custom: { id: "x", getProvider, updateSession: vi.fn() } },
      } as never,
      OPTIONS
    )
    expect(out).toBe(provided)
    expect(getProvider).toHaveBeenCalledWith(OPTIONS)
  })
})
