import { z } from "zod"
import { describe, expect, it } from "vitest"

import { defineAuthProvider, resolveAuth } from "../provider"
import { jwt } from "../providers/jwt/provider"
import { keycloak, oidc } from "../providers/oidc/provider"

const kcEnv = {
  AUTH_PROVIDER: "keycloak",
  AUTH_ISSUER: "http://idp.test/realms/foundry",
  AUTH_CLIENT_ID: "web",
}

describe("resolveAuth", () => {
  it("builds only the provider AUTH_PROVIDER names, from the list the app registered", () => {
    const auth = resolveAuth([oidc, keycloak, jwt], kcEnv)
    expect(auth.id).toBe("keycloak")
    expect("engine" in auth.backend && auth.backend.engine.id).toBe("keycloak")
  })

  it("lists the registered ids when the name is unknown or missing", () => {
    expect(() => resolveAuth([oidc, jwt], kcEnv)).toThrow(
      /oidc, jwt.*"keycloak"/
    )
    expect(() => resolveAuth([oidc], {})).toThrow(/got nothing/)
  })

  it("treats a variable that is set but empty as unset", () => {
    const auth = resolveAuth([keycloak], {
      ...kcEnv,
      AUTH_CLIENT_SECRET: "",
      AUTH_AUDIENCE: "",
      AUTH_TIMEOUT_MS: "",
    })
    expect("engine" in auth.backend).toBe(true)
  })

  it("validates only the variables the chosen provider owns", () => {
    expect(() =>
      resolveAuth([keycloak, jwt], { ...kcEnv, AUTH_ISSUER: "not a url" })
    ).toThrow()
    const jwtEnv = {
      AUTH_PROVIDER: "jwt",
      AUTH_JWT_LOGIN_URL: "http://api.test/login",
    }
    expect(() => resolveAuth([jwt], jwtEnv)).toThrow(/AUTH_JWT_SECRET/)
    const auth = resolveAuth([jwt], {
      ...jwtEnv,
      AUTH_JWT_SECRET: "x".repeat(32),
    })
    expect(auth.id).toBe("jwt")
  })

  it("parses the grants list and rejects an unknown grant", () => {
    const grants = (value: string) =>
      resolveAuth([keycloak], { ...kcEnv, AUTH_GRANTS: value })
    const auth = grants("password, device")
    expect(
      "engine" in auth.backend && auth.backend.engine.capabilities
    ).toMatchObject({
      password: true,
      device: true,
    })
    expect(() => grants("implicit")).toThrow()
  })

  it("does not fail a build for a missing variable, only the first use", async () => {
    const auth = resolveAuth([keycloak], {
      AUTH_PROVIDER: "keycloak",
      SKIP_ENV_VALIDATION: "1",
    })
    expect("custom" in auth.backend).toBe(true)
    await expect(
      "custom" in auth.backend
        ? auth.backend.custom.getProvider({ cookieName: "app" })
        : null
    ).rejects.toThrow(/not configured/)
  })

  it("takes a provider the core has never heard of (a custom backend)", async () => {
    const session = defineAuthProvider({
      id: "session-db",
      schema: z.object({ SESSION_DB_URL: z.string() }),
      create: (config) => ({
        custom: {
          id: `session-db:${config.SESSION_DB_URL}`,
          getProvider: async () => {
            throw new Error("not needed here")
          },
          updateSession: async () => {
            throw new Error("not needed here")
          },
        },
      }),
    })
    const auth = resolveAuth([oidc, session], {
      AUTH_PROVIDER: "session-db",
      SESSION_DB_URL: "db",
    })
    expect("custom" in auth.backend && auth.backend.custom.id).toBe(
      "session-db:db"
    )
  })
})
