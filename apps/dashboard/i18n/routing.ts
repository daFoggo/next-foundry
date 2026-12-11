import { defineRouting } from "next-intl/routing"

/**
 * English is the default and has no prefix (`/sign-in`); Vietnamese lives under `/vi`.
 * The URL alone picks the language (no Accept-Language guess).
 */
export const routing = defineRouting({
  locales: ["en", "vi"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
})

export type Locale = (typeof routing.locales)[number]
