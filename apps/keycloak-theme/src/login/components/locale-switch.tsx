import type { I18n } from "../i18n"

/** One link per enabled language. Keycloak switches language through its own links (`kc_locale`), so a choice is a page load. */
export function LocaleSwitch({ i18n }: { i18n: I18n }) {
  const { enabledLanguages, currentLanguage, msgStr } = i18n
  if (enabledLanguages.length < 2) return null
  return (
    <nav aria-label={msgStr("languageLabel")} className="flex gap-1 text-sm">
      {enabledLanguages.map(({ languageTag, label, href }) => (
        <a
          key={languageTag}
          href={href}
          title={label}
          aria-current={languageTag === currentLanguage.languageTag}
          className="rounded-md px-2 py-1 text-muted-foreground hover:text-foreground aria-[current=true]:bg-muted aria-[current=true]:text-foreground"
        >
          {languageTag.toUpperCase()}
        </a>
      ))}
    </nav>
  )
}
