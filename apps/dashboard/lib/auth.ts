import "server-only"

import { getAuthProvider as getProvider } from "@workspace/auth/server"
import type { AuthProvider } from "@workspace/auth/types"

import { auth, AUTH_OPTIONS } from "@/config/auth"

export type { Session } from "@workspace/auth/types"

/** The provider of this deployment (`AUTH_PROVIDER`, docs/08-auth-providers.md) bound to the dashboard cookie. */
export function getAuthProvider(): Promise<AuthProvider> {
  return getProvider(auth, AUTH_OPTIONS)
}
