import { getTranslations } from "next-intl/server"
import { Suspense } from "react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"

import {
  signInWithPasswordAction,
  signInWithRedirectAction,
} from "@/features/auth/actions"
import { SignInForm } from "@/features/auth/components/sign-in-form"
import { getAuthProvider } from "@/lib/auth"

export default async function SignInPage({
  searchParams,
}: PageProps<"/[locale]/sign-in">) {
  const t = await getTranslations("auth.signIn")
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          <Methods searchParams={searchParams} />
        </Suspense>
      </CardContent>
    </Card>
  )
}

/** The methods come from the selected provider, so they are known at request time. */
async function Methods({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/sign-in">["searchParams"]
}) {
  // Request data first: while prerendering it suspends, so the provider (absent at build) is never built.
  const { error } = await searchParams
  const provider = await getAuthProvider()
  return (
    <SignInForm
      methods={{
        redirect: provider.capabilities.redirect,
        password: provider.capabilities.password,
      }}
      redirectAction={signInWithRedirectAction}
      passwordAction={signInWithPasswordAction}
      initialError={error === "oauth" ? "oauth" : undefined}
    />
  )
}
