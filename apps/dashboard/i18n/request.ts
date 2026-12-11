import { hasLocale } from "next-intl"
import { getRequestConfig } from "next-intl/server"
import { notFound } from "next/navigation"
import * as rootParams from "next/root-params"

import { NAMESPACES } from "./namespaces"
import { routing } from "./routing"

/** One time zone for server render and hydration; show a user's own zone only after hydration. */
const TIME_ZONE = "UTC"

export default getRequestConfig(async ({ locale, requestLocale }) => {
  if (!locale) {
    // Root params keep pages static; Server Actions and Route Handlers have none, so they use the proxy's header.
    // locale() throws synchronously there (not a rejected promise), hence try/catch rather than .catch().
    let requested: string | undefined
    try {
      requested = await rootParams.locale()
    } catch {
      requested = await requestLocale
    }
    if (requested !== undefined && !hasLocale(routing.locales, requested))
      notFound()
    locale = requested ?? routing.defaultLocale
  }
  const catalogs = await Promise.all(
    NAMESPACES.map(
      async (namespace) =>
        [
          namespace,
          (await import(`../messages/${locale}/${namespace}.json`)).default,
        ] as const
    )
  )
  return {
    locale,
    timeZone: TIME_ZONE,
    messages: Object.fromEntries(catalogs),
  }
})
