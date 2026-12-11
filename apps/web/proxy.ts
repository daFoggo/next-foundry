import createIntlMiddleware from "next-intl/middleware"

import { routing } from "@/i18n/routing"

export default createIntlMiddleware(routing)

export const config = {
  // Static assets, metadata files and anything with a dot must not be rewritten to /[locale].
  matcher: ["/((?!_next/static|_next/image|__nextjs_font|.*\\..*).*)"],
}
