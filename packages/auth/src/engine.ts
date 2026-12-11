import type {
  AuthCapabilities,
  DeviceCodeStart,
  OAuthStartOptions,
  TokenSet,
  VerifiedClaims,
} from "./types"

/**
 * What a provider implements. The cookie handling (server.ts) and the session refresh (proxy.ts) are written once
 * against this seam; a new provider is one `Engine` and one line in the registry. Optional members are the ones
 * `capabilities` says the provider has.
 */
export type Engine = {
  id: string
  capabilities: AuthCapabilities
  /** The claims of an access token, or null when it is not valid for this app (signature, issuer, audience, expiry, client). */
  verify(accessToken: string): Promise<VerifiedClaims | null>
  /** Single-use refresh tokens are rotated here. Throws `TokenError`. */
  refresh(refreshToken: string): Promise<TokenSet>
  /** True while the provider still accepts the access token. Absent: the caller proves it with a refresh. */
  isActive?(accessToken: string): Promise<boolean>
  /** Ends the provider's session by a direct call. */
  logout(refreshToken: string): Promise<void>
  /** The URL that ends the provider's SSO session in the browser and comes back to `redirectTo`. */
  endSessionUrl?(idToken: string, redirectTo: string): Promise<string | null>
  authorizationUrl?(params: {
    redirectUri: string
    state: string
    codeChallenge: string
    options: OAuthStartOptions
  }): Promise<string>
  exchangeCode?(params: {
    code: string
    codeVerifier: string
    redirectUri: string
  }): Promise<TokenSet>
  password?(username: string, password: string): Promise<TokenSet>
  clientCredentials?(): Promise<TokenSet>
  deviceStart?(): Promise<DeviceCodeStart>
  devicePoll?(deviceCode: string): Promise<TokenSet | "pending" | "slow_down">
}
