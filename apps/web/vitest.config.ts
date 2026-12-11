import { fileURLToPath } from "node:url"

import { configDefaults, defineConfig } from "vitest/config"

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    environment: "node",
    // next-intl imports `next/server` without an extension, which Node's ESM resolver rejects; Vite resolves it.
    server: { deps: { inline: ["next-intl"] } },
    exclude: [...configDefaults.exclude, "e2e/**"],
  },
})
