import type { ExtendKcContext } from "keycloakify/login"

import type { KcEnvName, ThemeName } from "../kc.gen"

export type KcContextExtension = {
  themeName: ThemeName
  // oxlint-disable-next-line typescript/no-generated-empty-object-type -- no theme env vars yet
  properties: Record<KcEnvName, string>
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- no page needs extra fields
export type KcContextExtensionPerPage = {}

export type KcContext = ExtendKcContext<
  KcContextExtension,
  KcContextExtensionPerPage
>
