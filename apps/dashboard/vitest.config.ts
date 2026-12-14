import { fileURLToPath } from "node:url"

import { configDefaults, defineConfig } from "vitest/config"

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      // Outside Next, `server-only` throws on import; tests run on the server side.
      "server-only": fileURLToPath(
        new URL("./test/server-only.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "node",
    // next-intl imports `next/server` without an extension, which Node's ESM resolver rejects; Vite resolves it.
    server: { deps: { inline: ["next-intl"] } },
    exclude: [...configDefaults.exclude, "e2e/**"],
    env: {
      SKIP_ENV_VALIDATION: "",
      AUTH_PROVIDER: "jwt",
      AUTH_JWT_SECRET: "test-secret-test-secret-test-secret",
      AUTH_JWT_LOGIN_URL: "http://localhost:4010/auth/login",
      API_BASE_URL: "http://localhost:4010",
      NEXT_PUBLIC_APP_URL: "http://localhost:3001",
    },
  },
})
