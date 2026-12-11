import { describe, expect, it } from "vitest"

import { parsePublicEnv } from "../env.public"
import { parseServerEnv } from "../env"

describe("parseServerEnv", () => {
  it("defaults API_BASE_URL", () => {
    expect(parseServerEnv({}).API_BASE_URL).toBe("http://localhost:8000/api/v1")
  })

  it("rejects an invalid value", () => {
    expect(() => parseServerEnv({ API_BASE_URL: "nope" })).toThrow()
  })

  it("falls back to the default instead of throwing when validation is skipped", () => {
    expect(
      parseServerEnv({ API_BASE_URL: "nope", SKIP_ENV_VALIDATION: "1" })
    ).toEqual({ API_BASE_URL: "http://localhost:8000/api/v1" })
  })
})

describe("parsePublicEnv", () => {
  it("validates and honours the skip flag", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_APP_URL: "x" })).toThrow()
    expect(
      parsePublicEnv({ NEXT_PUBLIC_APP_URL: "x", SKIP_ENV_VALIDATION: "1" })
        .NEXT_PUBLIC_APP_URL
    ).toBe("http://localhost:3000")
  })
})
