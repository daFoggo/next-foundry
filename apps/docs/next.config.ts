import { createMDX } from "fumadocs-mdx/next"
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  turbopack: {
    // The standards are compiled from the repo's docs/ folder, which cannot resolve this app's
    // dependencies, so point the import that the MDX output adds at the app's copy.
    resolveAlias: {
      "fumadocs-core/server": "./node_modules/fumadocs-core/dist/server.js",
    },
  },
}

// The macro API compiles the collections declared in lib/source.ts.
const withMDX = createMDX()

export default withMDX(nextConfig)
