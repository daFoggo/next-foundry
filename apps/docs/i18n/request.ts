import { locale } from "next/root-params"
import { hasLocale } from "next-intl"
import { getRequestConfig } from "next-intl/server"

import { routing } from "@/i18n/routing"

// The locale comes from the [locale] root param, so no request header is read and pages stay static.
export default getRequestConfig(async () => {
  const requested = await locale()
  const active = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale
  return {
    locale: active,
    messages: (await import(`../messages/${active}.json`)).default,
  }
})
