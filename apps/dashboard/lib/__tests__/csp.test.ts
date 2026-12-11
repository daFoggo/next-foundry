import { describe, expect, it } from "vitest"

import { contentSecurityPolicy } from "../csp"

const formAction = (csp: string) =>
  csp.split("; ").find((directive) => directive.startsWith("form-action"))

describe("contentSecurityPolicy", () => {
  it("allows the issuer origin in form-action, read at call time", () => {
    const env = { AUTH_ISSUER: "https://id.example.com/realms/foundry" }
    expect(formAction(contentSecurityPolicy(env))).toBe(
      "form-action 'self' https://id.example.com"
    )
    expect(
      formAction(contentSecurityPolicy({ AUTH_ISSUER: "http://kc:8080/r" }))
    ).toBe("form-action 'self' http://kc:8080")
  })

  it("keeps form-action to 'self' without a valid issuer", () => {
    expect(formAction(contentSecurityPolicy({}))).toBe("form-action 'self'")
    expect(formAction(contentSecurityPolicy({ AUTH_ISSUER: "nope" }))).toBe(
      "form-action 'self'"
    )
  })

  it("upgrades to https in production only", () => {
    expect(contentSecurityPolicy({ NODE_ENV: "production" })).toContain(
      "upgrade-insecure-requests"
    )
    const dev = contentSecurityPolicy({ NODE_ENV: "development" })
    expect(dev).not.toContain("upgrade-insecure-requests")
    expect(dev).toContain("'unsafe-eval'")
  })
})
