// Old URLs of the previous site layout. Each moved page keeps a permanent redirect.
const locale = ":locale(en|vi)"

const cookbook: Record<string, string> = {
  "add-a-feature": "adding-a-feature",
  "add-a-language": "add-a-locale",
  "add-an-auth-provider": "add-an-auth-provider",
  "add-a-ui-component": "add-a-block",
  "theme-tokens": "change-theme-tokens",
}

const rules = [
  { source: `/${locale}/docs`, destination: "/:locale" },
  { source: `/${locale}/docs/cookbook`, destination: "/:locale/engineering" },
  ...Object.entries(cookbook).map(([from, to]) => ({
    source: `/${locale}/docs/cookbook/${from}`,
    destination: `/:locale/engineering/${to}`,
  })),
  { source: `/${locale}/docs/components`, destination: "/:locale/blocks" },
  {
    source: `/${locale}/docs/components/:slug`,
    destination: "/:locale/blocks",
  },
  { source: `/${locale}/standards`, destination: "/:locale/engineering" },
  {
    source: `/${locale}/standards/:slug`,
    destination: "/:locale/engineering/:slug",
  },
]

export const redirects = rules.map(({ source, destination }) => ({
  source,
  destination,
  permanent: true,
}))
