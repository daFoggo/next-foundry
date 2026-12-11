/**
 * Content-Security-Policy without nonces: nonces force dynamic rendering of every page
 * and are incompatible with Partial Prerendering (guides/content-security-policy).
 *
 * `proxy.ts` sets it on each request, so `AUTH_ISSUER` is a runtime variable: `headers()` in
 * `next.config.ts` is evaluated at build time and stays frozen in the image.
 */
export function contentSecurityPolicy(
  env: { AUTH_ISSUER?: string; NODE_ENV?: string } = process.env
): string {
  const isDev = env.NODE_ENV === "development"
  // The sign-in redirect flow sends the browser to the identity provider.
  const formActions = ["'self'"]
  if (env.AUTH_ISSUER) {
    try {
      formActions.push(new URL(env.AUTH_ISSUER).origin)
    } catch {
      // An invalid issuer fails in the auth provider, not here.
    }
  }

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    `form-action ${formActions.join(" ")}`,
    "frame-ancestors 'none'",
  ]
  // Upgrading to https would break http://localhost during development.
  if (!isDev) directives.push("upgrade-insecure-requests")
  return directives.join("; ")
}
