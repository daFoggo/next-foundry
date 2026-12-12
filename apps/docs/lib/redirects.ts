import { i18n } from "./i18n"

// Old URLs of the previous site layout. Each moved page keeps a permanent redirect.
// The old site prefixed every locale (`/en/docs`); English is now served without a prefix.
const cookbook: Record<string, string> = {
  "add-a-feature": "adding-a-feature",
  "add-a-language": "add-a-locale",
  "add-an-auth-provider": "add-an-auth-provider",
  "add-a-ui-component": "add-a-block",
  "theme-tokens": "change-theme-tokens",
}

const rules = [
  { from: "/docs", to: "" },
  { from: "/docs/cookbook", to: "/engineering" },
  ...Object.entries(cookbook).map(([from, to]) => ({
    from: `/docs/cookbook/${from}`,
    to: `/engineering/${to}`,
  })),
  { from: "/docs/components", to: "/blocks" },
  { from: "/docs/components/:slug", to: "/blocks" },
  { from: "/standards", to: "/engineering" },
  { from: "/standards/:slug", to: "/engineering/:slug" },
]

const localized = i18n.languages.flatMap((code) => {
  const prefix = code === i18n.defaultLanguage ? "" : `/${code}`
  return rules.map(({ from, to }) => ({
    source: `/${code}${from}`,
    destination: `${prefix}${to}` || "/",
    permanent: true,
  }))
})

// `/:path*` expands to an empty Location for the bare `/en`, which the browser reloads forever.
const bareEnglish = { source: "/en", destination: "/", permanent: true }

// Last: any other `/en/...` URL of the old prefixed site loses its prefix.
export const redirects = [
  ...localized,
  bareEnglish,
  { source: "/en/:path*", destination: "/:path*", permanent: true },
]
