import "server-only"

import { hasLocale } from "next-intl"
import { cookies } from "next/headers"

import { routing } from "./routing"

export const LOCALE_COOKIE = "NEXT_LOCALE"

/**
 * For Route Handlers, which have no `[locale]`: a `?locale=` the redirect to them carried, else the
 * NEXT_LOCALE cookie (set by the sign-in actions before they leave for the identity provider).
 */
export async function handlerLocale(searchParams?: URLSearchParams) {
  const fromUrl = searchParams?.get("locale")
  if (hasLocale(routing.locales, fromUrl)) return fromUrl
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value
  return hasLocale(routing.locales, fromCookie)
    ? fromCookie
    : routing.defaultLocale
}
