"use server"

import { getLocale } from "next-intl/server"
import { cookies } from "next/headers"
// oxlint-disable-next-line no-restricted-imports -- redirects to the identity provider, an external URL (docs/06-internationalization.md)
import { redirect as redirectExternal } from "next/navigation"

import { isExpectedAuthError } from "@workspace/auth/errors"

import { HOME_PATH, OAUTH_CALLBACK_PATH, SIGN_IN_PATH } from "@/config/routes"
import { LOCALE_COOKIE } from "@/i18n/cookie-locale"
import { getPathname, redirect } from "@/i18n/navigation"
import type { ActionFailure } from "@/lib/action-result"
import { getAuthProvider } from "@/lib/auth"
import { publicEnv } from "@/lib/env.public"

import { PasswordSignInSchema } from "./schemas"

/** The callback route has no `[locale]`: it reads this cookie to bring the user back in the same language. */

export async function signInWithPasswordAction(
  _previous: ActionFailure | undefined,
  formData: FormData
): Promise<ActionFailure | undefined> {
  const parsed = PasswordSignInSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  })
  if (!parsed.success) return { ok: false, error: "credentials" }

  try {
    const provider = await getAuthProvider()
    await provider.signInWithPassword(
      parsed.data.username,
      parsed.data.password
    )
  } catch (error) {
    // Only the identity provider's own answer (wrong password) is safe to show; an outage throws.
    if (isExpectedAuthError(error)) return { ok: false, error: "credentials" }
    throw error
  }
  return redirect({ href: HOME_PATH, locale: await getLocale() })
}

/** Starts the authorization code flow: the browser leaves for the identity provider's login page. */
export async function signInWithRedirectAction(): Promise<void> {
  const locale = await getLocale()
  ;(await cookies()).set(LOCALE_COOKIE, locale, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  })
  const provider = await getAuthProvider()
  const url = await provider.oauth.start(
    new URL(OAUTH_CALLBACK_PATH, publicEnv.NEXT_PUBLIC_APP_URL).href,
    { locale }
  )
  redirectExternal(url)
}

export async function signOutAction(): Promise<void> {
  const locale = await getLocale()
  const signInPath = getPathname({ href: SIGN_IN_PATH, locale })
  const provider = await getAuthProvider()
  // A provider with RP-initiated logout answers with its end-session URL; others clear the cookies right here.
  const endSession = await provider.signOut(
    new URL(signInPath, publicEnv.NEXT_PUBLIC_APP_URL).href
  )
  if (endSession) redirectExternal(endSession)
  redirect({ href: SIGN_IN_PATH, locale })
}
