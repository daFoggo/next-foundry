import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { SIGN_IN_PATH } from "@/config/routes"
import { handlerLocale } from "@/i18n/cookie-locale"
import { getPathname } from "@/i18n/navigation"
import { getAuthProvider } from "@/lib/auth"
import { publicEnv } from "@/lib/env.public"

/**
 * Landing point when the backend rejects a token the session still holds, or the DAL finds no session.
 * Server Components cannot clear cookies, so they redirect here; clearing the session also prevents a redirect loop.
 */
export async function GET(request: NextRequest) {
  const target = new URL(
    getPathname({
      href: SIGN_IN_PATH,
      locale: await handlerLocale(request.nextUrl.searchParams),
    }),
    publicEnv.NEXT_PUBLIC_APP_URL
  )

  // A cross-site request must not be able to sign a user out (logout CSRF).
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return NextResponse.redirect(target)

  try {
    await (await getAuthProvider()).signOut()
  } catch (error) {
    // Even if the provider's sign-out fails the user goes to sign-in.
    console.error("[auth] sign-out on expiry failed:", error)
  }
  return NextResponse.redirect(target)
}
