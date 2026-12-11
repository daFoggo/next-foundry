import createIntlMiddleware from "next-intl/middleware"
import type { NextRequest, NextResponse } from "next/server"

import { redirectWithSession, updateSession } from "@workspace/auth/proxy"

import { auth, AUTH_OPTIONS } from "@/config/auth"
import {
  AUTH_PAGES,
  HOME_PATH,
  isProtectedPath,
  SIGN_IN_PATH,
} from "@/config/routes"
import { routing } from "@/i18n/routing"
import { contentSecurityPolicy } from "@/lib/csp"
import { publicEnv } from "@/lib/env.public"

const handleI18nRouting = createIntlMiddleware(routing)
const LOCALE_PREFIX = new RegExp(`^/(${routing.locales.join("|")})(?=/|$)`)

/** The intl response (rewrite to `/[locale]/...`) must carry the session's refreshed cookies and cache headers. */
function withSession(intl: NextResponse, session: NextResponse) {
  for (const cookie of session.cookies.getAll()) intl.cookies.set(cookie)
  for (const [name, value] of session.headers)
    if (["cache-control", "expires", "pragma", "server-timing"].includes(name))
      intl.headers.set(name, value)
  return intl
}

/**
 * 1) Refresh the session so Server Components see fresh tokens (the only place tokens refresh).
 * 2) Optimistic redirect for protected paths. Real authorization is in the DAL.
 * 3) next-intl: unprefixed paths are English, `/vi/...` is Vietnamese; redirects keep the language.
 */
async function handle(request: NextRequest) {
  const start = performance.now()
  const { response, isAuthenticated } = await updateSession(
    request,
    AUTH_OPTIONS,
    auth
  )
  const duration = Math.max(0, performance.now() - start).toFixed(2)
  response.headers.set("Server-Timing", `proxy;dur=${duration}`)

  // Route Handlers under /auth (OAuth callback, expiry) and /api are not localized; /api runs through here only so
  // its session is refreshed like a page's (each handler still authorizes with the DAL).
  const handler = request.nextUrl.pathname
  if (handler.startsWith("/auth/") || handler.startsWith("/api/"))
    return response

  // Decoded as next-intl and the router will see it, so `/%69nvoices` is checked as `/invoices`.
  let path = request.nextUrl.pathname
  try {
    path = decodeURI(path)
  } catch {
    // Malformed escapes: keep the raw path; the router 404s it.
  }
  const prefix = LOCALE_PREFIX.exec(path)?.[0] ?? ""
  const pathname = path.slice(prefix.length) || "/"
  const localized = (to: string) =>
    new URL(`${prefix}${to}`, publicEnv.NEXT_PUBLIC_APP_URL)

  if (isProtectedPath(pathname) && !isAuthenticated)
    return redirectWithSession(localized(SIGN_IN_PATH), response)
  if (isAuthenticated && (AUTH_PAGES as readonly string[]).includes(pathname))
    return redirectWithSession(localized(HOME_PATH), response)
  return withSession(handleI18nRouting(request), response)
}

/** Adds the CSP to every response, redirects included. It reads `AUTH_ISSUER` per request, not at build. */
export async function proxy(request: NextRequest) {
  const response = await handle(request)
  response.headers.set("Content-Security-Policy", contentSecurityPolicy())
  return response
}

export const config = {
  // Static assets and files with a dot must not be rewritten to /[locale].
  matcher: ["/((?!_next/static|_next/image|__nextjs_font|.*\\..*).*)"],
}
