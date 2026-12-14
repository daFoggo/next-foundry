import { i18nBuilder } from "keycloakify/login"

import type { ThemeName } from "../kc.gen"

export const { useI18n } = i18nBuilder
  .withThemeName<ThemeName>()
  .withExtraLanguages({
    vi: { label: "Tiếng Việt", getMessages: () => import("./i18n.vi") },
  })
  .build()
