import type { ComponentType } from "react"

import LoginForm from "./login-form"

// One preview per block of registry.json. The key is the registry item name.
export const blocks = {
  "login-form": LoginForm,
} satisfies Record<string, ComponentType>

export type BlockName = keyof typeof blocks
