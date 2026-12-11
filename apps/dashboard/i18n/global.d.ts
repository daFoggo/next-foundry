import type auth from "../messages/en/auth.json"
import type common from "../messages/en/common.json"
import type errors from "../messages/en/errors.json"
import type invoices from "../messages/en/invoices.json"
import type layout from "../messages/en/layout.json"
import type { routing } from "./routing"

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number]
    Messages: {
      common: typeof common
      auth: typeof auth
      layout: typeof layout
      errors: typeof errors
      invoices: typeof invoices
    }
  }
}
