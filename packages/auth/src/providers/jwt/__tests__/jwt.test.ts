import { SignJWT } from "jose"
import { afterEach, describe, expect, it, vi } from "vitest"

import { jwtSchema } from "../config"
import { createJwtEngine } from "../engine"

const secret = "0123456789abcdef0123456789abcdef"
const config = (extra: Record<string, string> = {}, refresh = true) =>
  jwtSchema.parse({
    AUTH_JWT_SECRET: secret,
    AUTH_JWT_LOGIN_URL: "http://api.test/auth/login",
    ...(refresh && { AUTH_JWT_REFRESH_URL: "http://api.test/auth/refresh" }),
    ...extra,
  })
const sign = (claims: Record<string, unknown>) =>
  new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("u1")
    .setExpirationTime("10m")
    .sign(new TextEncoder().encode(secret))

afterEach(() => vi.unstubAllGlobals())

describe("jwt engine", () => {
  it("verifies a shared-secret token and reads roles from the configured claim", async () => {
    const engine = createJwtEngine(config({ AUTH_ROLES_CLAIM: "realm.roles" }))
    const claims = await engine.verify(
      await sign({ realm: { roles: ["admin"] }, email: "a@b.c" })
    )
    expect(claims).toMatchObject({
      userId: "u1",
      roles: ["admin"],
      email: "a@b.c",
    })
    expect(await engine.verify("garbage")).toBeNull()
  })

  it("shares one refresh between concurrent callers of the same token", async () => {
    const access = await sign({})
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ access_token: access, refresh_token: "r2" })
        )
    )
    vi.stubGlobal("fetch", fetchMock)
    const engine = createJwtEngine(config())
    await Promise.all([engine.refresh("shared-r"), engine.refresh("shared-r")])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("posts the login as a form (FastAPI) and takes expiry from the token when the body omits it", async () => {
    const access = await sign({})
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ access_token: access, refresh_token: "r" })
        )
    )
    vi.stubGlobal("fetch", fetchMock)
    const tokens = await createJwtEngine(config()).password!("ann", "pw")
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe("http://api.test/auth/login")
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe(
      "application/x-www-form-urlencoded"
    )
    expect(new URLSearchParams(init.body as string).get("username")).toBe("ann")
    expect(tokens.expires_in).toBeGreaterThan(500)
    expect(tokens.expires_in).toBeLessThanOrEqual(600)
  })

  it("posts the login as JSON when asked and refuses to refresh without a refresh URL", async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ access_token: "a" }))
    )
    vi.stubGlobal("fetch", fetchMock)
    await createJwtEngine(config({ AUTH_JWT_LOGIN_FORMAT: "json" })).password!(
      "ann",
      "pw"
    )
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(init.body as string)).toEqual({
      username: "ann",
      password: "pw",
    })
    await expect(
      createJwtEngine(config({}, false) as never).refresh("r")
    ).rejects.toThrow()
  })
})
