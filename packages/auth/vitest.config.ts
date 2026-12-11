import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    // `config.ts` validates at import time, as the apps do at startup.
    env: {
      AUTH_PROVIDER: "keycloak",
      AUTH_ISSUER: "http://idp.test/realms/foundry",
      AUTH_CLIENT_ID: "foundry-web",
      AUTH_CLIENT_SECRET: "test-secret",
    },
  },
})
