import "server-only"

import { io } from "next/cache"
import { cookies } from "next/headers"

import {
  DEFAULT_ACCESS_MAX_AGE,
  DEFAULT_REFRESH_MAX_AGE,
  deleteTokenCookie,
  getCookieNames,
  parsePkceCookie,
  pkceCookieName,
  readTokenCookie,
  STATE_PATTERN,
  tokenCookieOptions,
  writeTokenCookie,
} from "./cookies"
import type { Engine } from "./engine"
import { AuthError } from "./errors"
import { createPkce } from "./pkce"
import type { ResolvedAuth } from "./provider"
import type { AuthOptions, AuthProvider, Session, TokenSet } from "./types"

type CookieStore = Awaited<ReturnType<typeof cookies>>

const unsupported = (engine: Engine, what: string) =>
  new AuthError(`The ${engine.id} provider does not support ${what}`)

/** The provider of this deployment (`AUTH_PROVIDER`, resolved in config/auth.ts) bound to one app's cookie. */
export async function getAuthProvider(
  auth: ResolvedAuth,
  options: AuthOptions
): Promise<AuthProvider> {
  if ("custom" in auth.backend) return auth.backend.custom.getProvider(options)
  return createProvider(auth.backend.engine, options)
}

export function createProvider(
  engine: Engine,
  options: AuthOptions
): AuthProvider {
  const names = getCookieNames(options.cookieName)

  /** Writes the token cookies; the one place for the callback, the refresh and a token sign-in. */
  function storeTokens(store: CookieStore, tokens: TokenSet) {
    const refreshMaxAge = tokens.refresh_expires_in || DEFAULT_REFRESH_MAX_AGE
    const existing = store.getAll().map((c) => c.name)
    writeTokenCookie(
      store,
      existing,
      names.access,
      tokens.access_token,
      tokens.expires_in || DEFAULT_ACCESS_MAX_AGE
    )
    if (tokens.refresh_token)
      writeTokenCookie(
        store,
        existing,
        names.refresh,
        tokens.refresh_token,
        refreshMaxAge
      )
    if (tokens.id_token)
      writeTokenCookie(
        store,
        existing,
        names.id,
        tokens.id_token,
        refreshMaxAge
      )
  }

  async function getSession(): Promise<Session | null> {
    await io()
    const accessToken = readTokenCookie(await cookies(), names.access)
    if (!accessToken) return null
    const claims = await engine.verify(accessToken)
    if (!claims) return null
    return {
      userId: claims.userId,
      accessToken,
      name: claims.name,
      email: claims.email,
      picture: claims.picture,
      roles: claims.roles,
    }
  }

  /** Verifies the tokens (signature, issuer, client) before any cookie is written, then stores them. */
  async function acceptTokens(store: CookieStore, tokens: TokenSet) {
    if (!(await engine.verify(tokens.access_token))) {
      const opaque = tokens.access_token.split(".").length !== 3
      throw new AuthError(
        opaque
          ? "Access token rejected: it is not a JWT. Configure the provider to issue JWT access tokens."
          : "Access token rejected: not valid for this app",
        { expected: true }
      )
    }
    storeTokens(store, tokens)
  }

  async function signInWithTokens(tokens: TokenSet) {
    await acceptTokens(await cookies(), tokens)
  }

  return {
    id: engine.id,
    capabilities: engine.capabilities,
    getSession,
    signInWithTokens,

    async verifySessionFresh() {
      await io()
      const session = await getSession()
      if (!session) return null
      // Without introspection the verified token is all there is: refreshing is the proxy's job.
      if (!engine.isActive) return session
      return (await engine.isActive(session.accessToken)) ? session : null
    },

    async signOut(redirectTo) {
      const store = await cookies()
      const refreshToken = readTokenCookie(store, names.refresh)
      const idToken = readTokenCookie(store, names.id)
      try {
        if (redirectTo && idToken && engine.endSessionUrl) {
          const url = await engine.endSessionUrl(idToken, redirectTo)
          if (url) return url
        }
        if (refreshToken) await engine.logout(refreshToken)
      } catch (error) {
        console.warn("[auth] logout error:", error)
      } finally {
        const existing = store.getAll().map((c) => c.name)
        deleteTokenCookie(store, existing, names.access)
        deleteTokenCookie(store, existing, names.refresh)
        deleteTokenCookie(store, existing, names.id)
        // One PKCE cookie per sign-in attempt, named after its state: drop every one that is left.
        for (const { name } of store.getAll())
          if (name.startsWith(`${names.pkce}.`)) store.delete(name)
      }
      return undefined
    },

    async signInWithPassword(username, password) {
      if (!engine.password) throw unsupported(engine, "username and password")
      await signInWithTokens(await engine.password(username, password))
    },

    async clientCredentials() {
      if (!engine.clientCredentials)
        throw unsupported(engine, "client credentials")
      return engine.clientCredentials()
    },

    oauth: {
      async start(redirectTo, startOptions = {}) {
        if (!engine.authorizationUrl)
          throw unsupported(engine, "the redirect flow")
        const pkce = createPkce()
        const url = await engine.authorizationUrl({
          redirectUri: redirectTo,
          state: pkce.state,
          codeChallenge: pkce.codeChallenge,
          options: startOptions,
        })
        ;(await cookies()).set(
          pkceCookieName(names, pkce.state),
          JSON.stringify({
            state: pkce.state,
            codeVerifier: pkce.codeVerifier,
            redirectUri: redirectTo,
          }),
          tokenCookieOptions(600)
        )
        return url
      },

      async exchangeCode(code, state) {
        if (!engine.exchangeCode) throw unsupported(engine, "the redirect flow")
        const store = await cookies()
        if (!state || !STATE_PATTERN.test(state))
          throw new AuthError("State mismatch: possible CSRF attempt.", {
            expected: true,
          })
        const name = pkceCookieName(names, state)
        const pkce = parsePkceCookie(store.get(name)?.value)
        store.delete(name)
        if (!pkce)
          throw new AuthError("Invalid or expired PKCE state session.", {
            expected: true,
          })
        if (state !== pkce.state)
          throw new AuthError("State mismatch: possible CSRF attempt.", {
            expected: true,
          })

        await acceptTokens(
          store,
          await engine.exchangeCode({
            code,
            codeVerifier: pkce.codeVerifier,
            redirectUri: pkce.redirectUri,
          })
        )
      },
    },

    device: {
      async start() {
        if (!engine.deviceStart) throw unsupported(engine, "the device flow")
        return engine.deviceStart()
      },
      async poll(deviceCode) {
        if (!engine.devicePoll) throw unsupported(engine, "the device flow")
        const result = await engine.devicePoll(deviceCode)
        if (typeof result === "string") return result
        await signInWithTokens(result)
        return "done"
      },
    },
  }
}
