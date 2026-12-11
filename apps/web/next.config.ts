import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

// Turbopack compiles workspace packages (e.g. @workspace/ui) automatically,
// so `transpilePackages` is not needed here.
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
}

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig)
