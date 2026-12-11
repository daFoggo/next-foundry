// Oxlint has no `no-restricted-syntax`; this runs ESLint's own rule as an Oxlint JS plugin (alpha API).
import { builtinRules } from "eslint/use-at-your-own-risk"

export default {
  meta: { name: "rs" },
  rules: { "no-restricted-syntax": builtinRules.get("no-restricted-syntax") },
}
