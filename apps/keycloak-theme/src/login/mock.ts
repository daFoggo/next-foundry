import { createGetKcContextMock } from "keycloakify/login/KcContext"
import { kcContextMocks } from "keycloakify/login/KcContext/kcContextMocks"

import { kcEnvDefaults, themeNames } from "../kc.gen"
import type { KcContext } from "./KcContext"

const { getKcContextMock } = createGetKcContextMock({
  kcContextExtension: {
    themeName: themeNames[0],
    properties: { ...kcEnvDefaults },
  },
  kcContextExtensionPerPage: {},
  overrides: {},
  overridesPerPage: {},
})

/** Dev-only preview data (`pnpm dev`): ?page=<pageId>&lang=en|vi. */
export function mockKcContext(params: URLSearchParams): KcContext {
  const requested = params.get("page")
  const pageId =
    kcContextMocks.find((mock) => mock.pageId === requested)?.pageId ??
    "login.ftl"
  const lang = params.get("lang") === "vi" ? "vi" : "en"
  return getKcContextMock({
    pageId,
    overrides: {
      locale: {
        currentLanguageTag: lang,
        supported: [
          { languageTag: "en", label: "English", url: "?lang=en" },
          { languageTag: "vi", label: "Tiếng Việt", url: "?lang=vi" },
        ],
      },
    },
  })
}
