import type about from "../messages/en/about.json"
import type common from "../messages/en/common.json"
import type errors from "../messages/en/errors.json"
import type home from "../messages/en/home.json"
import type layout from "../messages/en/layout.json"
import type { routing } from "./routing"

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number]
    Messages: {
      common: typeof common
      layout: typeof layout
      home: typeof home
      about: typeof about
      errors: typeof errors
    }
  }
}
