import { defineRouting } from "next-intl/routing"

// The prefix is always shown (/en, /vi): every page stays static and the URL names its language.
export const routing = defineRouting({
  locales: ["en", "vi"],
  defaultLocale: "en",
  localePrefix: "always",
  localeDetection: false,
})

export type Locale = (typeof routing.locales)[number]
