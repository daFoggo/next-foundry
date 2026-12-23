import { fileURLToPath } from "node:url"

import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

// Turbopack compiles workspace packages (e.g. @workspace/ui) automatically,
// so `transpilePackages` is not needed here.
const nextConfig: NextConfig = {
  // Only the Dockerfile asks for it: on Windows, Turborepo restores its symlinks broken from the cache.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  // The monorepo root, so the standalone trace includes workspace packages.
  outputFileTracingRoot: fileURLToPath(new URL("../..", import.meta.url)),
  cacheComponents: true,
  partialPrefetching: true,
}

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig)
