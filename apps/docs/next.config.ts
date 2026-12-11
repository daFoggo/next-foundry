import { createMDX } from "fumadocs-mdx/next"
import type { NextConfig } from "next"

import { redirects } from "./lib/redirects"

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => redirects,
}

// The macro API compiles the collections declared in lib/source.ts.
export default createMDX()(nextConfig)
