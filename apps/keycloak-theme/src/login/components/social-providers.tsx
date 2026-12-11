import { kcSanitize } from "keycloakify/lib/kcSanitize"

import { buttonVariants } from "@workspace/ui/components/button"

import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

type Provider = NonNullable<
  NonNullable<
    Extract<KcContext, { pageId: "login.ftl" }>["social"]
  >["providers"]
>[number]

/** One button per identity provider the realm lists, with the name the realm gives it. */
export function SocialProviders({
  providers,
  i18n,
  showDivider = true,
}: {
  providers: Provider[] | undefined
  i18n: I18n
  showDivider?: boolean
}) {
  if (!providers?.length) return null
  return (
    <div className="flex flex-col gap-3">
      {providers.map((p) => (
        <a
          key={p.alias}
          id={`social-${p.alias}`}
          aria-label={p.displayName}
          href={p.loginUrl}
          className={`${buttonVariants({ variant: "outline", size: "lg" })} w-full`}
        >
          <span
            // The provider's display name from the realm, sanitized by keycloakify.
            dangerouslySetInnerHTML={{
              __html: kcSanitize(i18n.msgStr("continueWith", p.displayName)),
            }}
          />
        </a>
      ))}
      {showDivider ? (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          {i18n.msg("orContinueWith")}
          <span className="h-px flex-1 bg-border" />
        </div>
      ) : null}
    </div>
  )
}
