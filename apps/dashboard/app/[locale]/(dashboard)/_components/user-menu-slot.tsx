import { signOutAction } from "@/features/auth/actions"
import { verifySession } from "@/lib/dal"

import { UserMenu } from "@/components/layout/user-menu"

/** Request-time: reads the session. Render it under `<Suspense>`. */
export async function UserMenuSlot() {
  const session = await verifySession()
  return (
    <UserMenu
      name={session.name ?? session.email ?? session.userId}
      email={session.email}
      signOutAction={signOutAction}
    />
  )
}
