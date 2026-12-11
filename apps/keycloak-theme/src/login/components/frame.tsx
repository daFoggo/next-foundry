import { WORDMARK } from "../../brand"
import type { I18n } from "../i18n"
import { LocaleSwitch } from "./locale-switch"

/** The page frame every Keycloak page renders in: wordmark, language switch, one centered column. */
export function Frame({
  i18n,
  children,
}: {
  i18n: I18n
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between px-6">
        <span className="text-base font-semibold tracking-tight">
          {WORDMARK}
        </span>
        <LocaleSwitch i18n={i18n} />
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="flex w-full max-w-sm flex-col gap-6">{children}</div>
      </main>
    </div>
  )
}

export function Heading({ title }: { title: React.ReactNode }) {
  return <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
}
