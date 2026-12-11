import { createMDX } from "fumadocs-mdx/next"
import { fileURLToPath } from "node:url"

import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

import { redirects } from "./lib/redirects"

const nextConfig: NextConfig = {
  output: "standalone",
  // The monorepo root, so the standalone trace includes workspace packages.
  outputFileTracingRoot: fileURLToPath(new URL("../..", import.meta.url)),
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => redirects,
}

const withIntl = createNextIntlPlugin("./i18n/request.ts")
// The macro API compiles the collections declared in lib/source.ts.
const withMDX = createMDX()

export default withIntl(withMDX(nextConfig))
