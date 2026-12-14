import { resolveAuth } from "@workspace/auth/provider"
import { jwt } from "@workspace/auth/providers/jwt"
import { keycloak, oidc } from "@workspace/auth/providers/oidc"
import type { AuthOptions } from "@workspace/auth/types"

/** The dashboard's own session cookie (apps on one host need distinct names). */
export const AUTH_OPTIONS = {
  cookieName: "foundry-dashboard-auth",
} as const satisfies AuthOptions

/**
 * The providers this app bundles; `AUTH_PROVIDER` picks one (docs/08-auth-providers.md).
 * Drop a provider from the list to keep its code out of the bundle.
 */
export const auth = resolveAuth([keycloak, oidc, jwt])
