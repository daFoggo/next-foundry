import type { NextResponse } from "next/server"

/** Per-app settings. Each app has its own cookie so sessions stay apart (apps share `localhost` in development). */
export type AuthOptions = { cookieName: string }

/** Provider-agnostic session. `accessToken` goes to the backend as Bearer. Permissions derive from `roles` (permissions.ts). */
export type Session = {
  userId: string
  accessToken: string
  name: string | null
  email: string | null
  roles: string[]
}

/** Tokens as the identity provider's token endpoint returns them. */
export type TokenSet = {
  access_token: string
  refresh_token?: string
  id_token?: string
  expires_in: number
  refresh_expires_in?: number
}

export type VerifiedClaims = {
  userId: string
  name: string | null
  email: string | null
  roles: string[]
  /** Seconds since the epoch. */
  exp: number
}

/** What a provider can do beyond the redirect flow; the sign-in UI shows only what exists. */
export type AuthCapabilities = {
  /** Authorization code + PKCE redirect: the login page, social and enterprise sign-in, MFA, WebAuthn. */
  redirect: boolean
  /** Username and password posted from the app (Keycloak direct grant, or a FastAPI-style login endpoint). */
  password: boolean
  /** Device authorization grant (RFC 8628): sign in on a second device. */
  device: boolean
  /** Client credentials: a token for the app itself (server to server), no user. */
  service: boolean
}

export type DeviceCodeStart = {
  deviceCode: string
  userCode: string
  verificationUri: string
  verificationUriComplete?: string
  expiresIn: number
  interval: number
}

export type OAuthStartOptions = {
  /** Identity provider alias (Keycloak `kc_idp_hint`): skips the login page for that provider. */
  provider?: string
  /** Language of the provider's pages (`ui_locales`). */
  locale?: string
  /** An account action the provider runs on its own page (Keycloak `kc_action`, e.g. UPDATE_PASSWORD). */
  action?: string
  /** Forces a fresh sign-in (`prompt=login&max_age=0`). */
  reauth?: boolean
}

/** Server-side contract (Server Components, Server Actions, Route Handlers). */
export interface AuthProvider {
  readonly id: string
  readonly capabilities: AuthCapabilities
  /** Verified session, or null. Never refreshes tokens (the proxy does). */
  getSession(): Promise<Session | null>
  /** Like `getSession`, but asks the provider whether the session is still valid (not revoked). Use before sensitive actions. */
  verifySessionFresh(): Promise<Session | null>
  /**
   * Clears the session cookies. With `redirectTo` it returns the provider's end-session URL (RP-initiated logout):
   * redirect the browser there and it comes back to `redirectTo`. Without it the session is ended by a direct call.
   */
  signOut(redirectTo?: string): Promise<string | void>
  /** Reissues the token so claims copied from user data are current. Call it from the Server Action that changed that data. */
  refreshSession(): Promise<void>
  /** Signs in with tokens obtained elsewhere: verifies the access token like `getSession`, throws if invalid, then stores the cookies. */
  signInWithTokens(tokens: TokenSet): Promise<void>
  /** Username and password. Throws an expected `AuthError` for wrong credentials. Needs `capabilities.password`. */
  signInWithPassword(username: string, password: string): Promise<void>
  /** A token for the app itself. Needs `capabilities.service`. Not stored in cookies. */
  clientCredentials(): Promise<TokenSet>
  /** Redirect flow. Needs `capabilities.redirect`. */
  oauth: {
    /** The URL to send the browser to. */
    start(redirectTo: string, options?: OAuthStartOptions): Promise<string>
    /** Completes the flow on the callback route. Throws an `AuthError` on failure. */
    exchangeCode(code: string, state?: string | null): Promise<void>
  }
  /** Device flow. Needs `capabilities.device`. */
  device: {
    start(): Promise<DeviceCodeStart>
    /** Resolves `pending` until the user approves; stores the cookies on success. */
    poll(deviceCode: string): Promise<"pending" | "slow_down" | "done">
  }
}

export type ProxyAuthResult = {
  /** Response to return from `proxy.ts` (carries refreshed cookies). */
  response: NextResponse
  /** Optimistic: a session exists. Real authorization is done in the DAL. */
  isAuthenticated: boolean
}
