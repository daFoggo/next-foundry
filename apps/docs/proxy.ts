import { createI18nMiddleware } from "fumadocs-core/i18n/middleware"

import { i18n } from "@/lib/i18n"

export default createI18nMiddleware(i18n)

export const config = {
  // Skip the API, Next internals, the shadcn registry output and files with an extension.
  matcher: ["/((?!api|_next|r/|.*\\..*).*)"],
}
