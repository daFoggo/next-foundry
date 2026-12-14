import { lazy, Suspense } from "react"
import DefaultPage from "keycloakify/login/DefaultPage"
import Template from "keycloakify/login/Template"

import { useI18n } from "./i18n"
import type { KcContext } from "./KcContext"

const UserProfileFormFields = lazy(
  () => import("keycloakify/login/UserProfileFormFields")
)

export default function KcPage({ kcContext }: { kcContext: KcContext }) {
  const { i18n } = useI18n({ kcContext })
  if (i18n.isFetchingTranslations) return null
  return (
    <Suspense>
      <DefaultPage
        kcContext={kcContext}
        i18n={i18n}
        Template={Template}
        doUseDefaultCss
        UserProfileFormFields={UserProfileFormFields}
        doMakeUserConfirmPassword
      />
    </Suspense>
  )
}
