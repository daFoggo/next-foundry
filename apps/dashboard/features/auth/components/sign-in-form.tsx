"use client"

import { useTranslations } from "next-intl"
import { useActionState } from "react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Separator } from "@workspace/ui/components/separator"

import type { ActionFailure } from "@/lib/action-result"

type Props = {
  /** What the selected provider supports (`AuthProvider.capabilities`); only those methods render. */
  methods: { redirect: boolean; password: boolean }
  redirectAction: () => Promise<void>
  passwordAction: (
    previous: ActionFailure | undefined,
    formData: FormData
  ) => Promise<ActionFailure | undefined>
  /** From `?error=` after a failed redirect flow. */
  initialError?: "oauth"
}

export function SignInForm({
  methods,
  redirectAction,
  passwordAction,
  initialError,
}: Props) {
  const t = useTranslations("auth.signIn")
  const [state, formAction, pending] = useActionState(passwordAction, undefined)

  if (!methods.redirect && !methods.password)
    return <p role="alert">{t("noMethods")}</p>

  const error = state ? "credentials" : initialError

  return (
    <div className="grid gap-4">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${error}`)}
        </p>
      )}
      {methods.redirect && (
        <form action={redirectAction}>
          <Button type="submit" className="w-full">
            {t("redirect")}
          </Button>
        </form>
      )}
      {methods.redirect && methods.password && (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Separator className="flex-1" />
          {t("or")}
          <Separator className="flex-1" />
        </div>
      )}
      {methods.password && (
        <form action={formAction} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="username">{t("username")}</Label>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">{t("password")}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          <Button type="submit" disabled={pending}>
            {t("submit")}
          </Button>
        </form>
      )}
    </div>
  )
}
