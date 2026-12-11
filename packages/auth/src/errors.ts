/**
 * A failure of the sign-in machinery. `expected` marks what is the identity provider's answer (wrong password,
 * rejected code, expired state): safe to show. Anything else is an outage or a mistake: rethrow it.
 * Callers test `isExpectedAuthError`, never the message text.
 */
export class AuthError extends Error {
  readonly expected: boolean
  readonly status?: number
  readonly code?: string

  constructor(
    message: string,
    options: {
      expected?: boolean
      status?: number
      code?: string
      cause?: unknown
    } = {}
  ) {
    super(message, { cause: options.cause })
    this.name = "AuthError"
    this.expected = options.expected ?? false
    this.status = options.status
    this.code = options.code
  }
}

/** The identity provider's token endpoint answered with an HTTP error. `status` tells a rejection (4xx) from an outage (5xx). */
export class TokenError extends AuthError {
  constructor(status: number, message: string, code?: string) {
    super(message, { expected: status >= 400 && status < 500, status, code })
    this.name = "TokenError"
  }
}

export function isExpectedAuthError(error: unknown): error is AuthError {
  return error instanceof AuthError && error.expected
}

/** A refresh the provider rejected for good (the token is revoked or expired), as opposed to an outage or a deployment mistake. */
export function isRejectedGrant(error: unknown): boolean {
  return (
    error instanceof TokenError &&
    error.status === 400 &&
    error.code === "invalid_grant"
  )
}
