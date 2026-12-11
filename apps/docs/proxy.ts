import createMiddleware from "next-intl/middleware"

import { routing } from "@/i18n/routing"

export default createMiddleware(routing)

export const config = {
  // Skip the API, Next internals, the shadcn registry output and files with an extension.
  matcher: ["/((?!api|_next|r/|.*\\..*).*)"],
}
