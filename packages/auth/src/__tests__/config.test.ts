import { describe, expect, it } from "vitest"

import { parseAuthConfig } from "../config"

const keycloak = {
  AUTH_PROVIDER: "keycloak",
  AUTH_ISSUER: "http://localhost:8080/realms/foundry",
  AUTH_CLIENT_ID: "web",
}

describe("parseAuthConfig", () => {
  it("accepts keycloak and fills defaults", () => {
    const config = parseAuthConfig(keycloak)
    expect(config).toMatchObject({
      AUTH_PROVIDER: "keycloak",
      AUTH_SCOPE: "openid profile email",
      AUTH_TIMEOUT_MS: 10_000,
      AUTH_GRANTS: [],
    })
  })

  it("parses the grants list and rejects an unknown grant", () => {
    expect(
      parseAuthConfig({ ...keycloak, AUTH_GRANTS: "password, device" })
    ).toMatchObject({ AUTH_GRANTS: ["password", "device"] })
    expect(() =>
      parseAuthConfig({ ...keycloak, AUTH_GRANTS: "implicit" })
    ).toThrow()
  })

  it("rejects an unknown provider and a missing issuer", () => {
    expect(() =>
      parseAuthConfig({ ...keycloak, AUTH_PROVIDER: "saml" })
    ).toThrow()
    expect(() =>
      parseAuthConfig({ AUTH_PROVIDER: "oidc", AUTH_CLIENT_ID: "web" })
    ).toThrow()
  })

  it("needs a secret or a JWKS URL for jwt", () => {
    const jwt = {
      AUTH_PROVIDER: "jwt",
      AUTH_JWT_LOGIN_URL: "http://localhost:8000/auth/login",
    }
    expect(() => parseAuthConfig(jwt)).toThrow(/AUTH_JWT_SECRET/)
    expect(
      parseAuthConfig({ ...jwt, AUTH_JWT_SECRET: "x".repeat(32) })
    ).toMatchObject({ AUTH_PROVIDER: "jwt", AUTH_JWT_LOGIN_FORMAT: "form" })
  })

  it("falls back to placeholders only while building", () => {
    expect(() => parseAuthConfig({})).toThrow()
    expect(parseAuthConfig({ SKIP_ENV_VALIDATION: "1" })).toMatchObject({
      AUTH_PROVIDER: "oidc",
    })
  })
})
