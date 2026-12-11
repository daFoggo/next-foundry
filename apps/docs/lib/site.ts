// Set NEXT_PUBLIC_REGISTRY_URL to the deployed docs origin: it feeds the install command and the
// absolute URLs of the hreflang alternates.
export const siteUrl =
  process.env.NEXT_PUBLIC_REGISTRY_URL ?? "http://localhost:3002"

// Root docs link to files outside the site (`../apps/...`); they open in the repository.
export const repoUrl =
  process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/daFoggo/next-foundary"
