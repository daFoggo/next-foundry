import { describe, expect, it } from "vitest"

import {
  CHUNK_SIZE,
  deleteTokenCookie,
  planTokenCookies,
  readTokenCookie,
  removeTokenCookies,
} from "../cookies"

const jarOf = (entries: Record<string, string>) => ({
  get: (name: string) =>
    name in entries ? { value: entries[name] as string } : undefined,
})
const apply = (
  jar: Record<string, string>,
  plan: ReturnType<typeof planTokenCookies>
) => {
  for (const name of plan.remove) delete jar[name]
  for (const { name, value } of plan.set) jar[name] = value
}

describe("token cookies", () => {
  it("keeps a small token in one cookie", () => {
    const plan = planTokenCookies([], "app.access", "abc")
    expect(plan).toEqual({
      set: [{ name: "app.access", value: "abc" }],
      remove: [],
    })
  })

  it("splits a token over the cookie size limit and reads it back", () => {
    const token = "x".repeat(CHUNK_SIZE * 2 + 10)
    const plan = planTokenCookies([], "app.access", token)
    expect(plan.set.map((c) => c.name)).toEqual([
      "app.access.0",
      "app.access.1",
      "app.access.2",
    ])
    expect(plan.set.every((c) => c.value.length <= CHUNK_SIZE)).toBe(true)
    const jar: Record<string, string> = {}
    apply(jar, plan)
    expect(readTokenCookie(jarOf(jar), "app.access")).toBe(token)
  })

  it("drops stale chunks when the token shrinks, and the whole cookie when it grows", () => {
    const jar: Record<string, string> = {}
    apply(jar, planTokenCookies([], "app.access", "y".repeat(CHUNK_SIZE + 1)))
    expect(Object.keys(jar)).toEqual(["app.access.0", "app.access.1"])
    apply(jar, planTokenCookies(Object.keys(jar), "app.access", "small"))
    expect(jar).toEqual({ "app.access": "small" })
    apply(
      jar,
      planTokenCookies(
        Object.keys(jar),
        "app.access",
        "z".repeat(CHUNK_SIZE + 1)
      )
    )
    expect(Object.keys(jar)).toEqual(["app.access.0", "app.access.1"])
  })

  it("never touches another token's cookies", () => {
    const existing = ["app.access.0", "app.refresh", "app.refresh.0", "app.id"]
    expect(removeTokenCookies(existing, "app.access")).toEqual(["app.access.0"])
    expect(removeTokenCookies(existing, "app.refresh")).toEqual([
      "app.refresh",
      "app.refresh.0",
    ])
  })

  it("treats a gap in the chunks as no token", () => {
    expect(
      readTokenCookie(jarOf({ "app.access.1": "b" }), "app.access")
    ).toBeUndefined()
  })
})

describe("deleteTokenCookie", () => {
  it("clears the whole cookie and every chunk", () => {
    const deleted: string[] = []
    deleteTokenCookie(
      { delete: (n) => deleted.push(n) },
      ["app.access.0", "app.access.1", "app.id"],
      "app.access"
    )
    expect(deleted.toSorted()).toEqual([
      "app.access",
      "app.access.0",
      "app.access.1",
    ])
  })
})
