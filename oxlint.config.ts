import { defineConfig } from "oxlint"

import {
  appImportBans,
  appSyntax,
  designSyntax,
  uiImportBans,
} from "./lint/design-system.mjs"

const restrictedSyntax = (selectors: unknown[]) =>
  ["error", ...selectors] as never
const restrictedImports = (paths: unknown[]) => ["error", { paths }] as never

export default defineConfig({
  plugins: [
    "typescript",
    "react",
    "nextjs",
    "jsx-a11y",
    "import",
    "oxc",
    "promise",
    "node",
    "unicorn",
  ],
  jsPlugins: ["./lint/rs.mjs", "eslint-plugin-turbo"],
  categories: {
    correctness: "error",
    suspicious: "error",
    perf: "error",
  },
  options: { typeAware: true, typeCheck: false },
  ignorePatterns: [
    "**/.next/**",
    "**/dist/**",
    "**/.turbo/**",
    "**/coverage/**",
    "**/next-env.d.ts",
    "apps/keycloak-theme/src/kc.gen.tsx",
    ".agents/**",
    ".claude/**",
  ],
  rules: {
    // React
    "react/no-array-index-key": "error",
    "react/jsx-no-constructed-context-values": "error",
    "react/no-object-type-as-default-prop": "error",
    "react/no-deriving-state-in-effects": "error",
    "react/button-has-type": "error",
    "react/jsx-no-target-blank": "error",
    "react/jsx-no-useless-fragment": "error",
    "react/self-closing-comp": "error",
    "react/hook-use-state": "error",
    "react/no-danger": "error",
    "react/no-unstable-nested-components": "error",
    "react/exhaustive-effect-dependencies": "error",
    "react/react-in-jsx-scope": "off", // automatic JSX runtime
    // TypeScript
    "typescript/consistent-type-imports": "error",
    "typescript/consistent-type-exports": "error",
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "error",
    "typescript/no-floating-promises": "error",
    "typescript/no-misused-promises": "error",
    "typescript/await-thenable": "error",
    "typescript/switch-exhaustiveness-check": "error",
    "unicorn/consistent-function-scoping": "off",
    "typescript/no-unsafe-type-assertion": "off", // too noisy at trust boundaries
    // Core and imports
    "eslint/eqeqeq": "error",
    "eslint/no-var": "error",
    "eslint/prefer-const": "error",
    "eslint/no-console": ["error", { allow: ["warn", "error"] }],
    "eslint/no-unused-vars": [
      "error",
      { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
    ],
    "import/no-unassigned-import": "off", // CSS and polyfill imports
    "import/no-cycle": "error",
    "import/no-duplicates": "error",
    "promise/no-return-wrap": "error",
    // Turborepo
    "turbo/no-undeclared-env-vars": "error",
  },
  overrides: [
    {
      // shadcn primitives legitimately use arbitrary values and dark: pairs.
      files: ["packages/ui/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-imports": restrictedImports(
          uiImportBans.filter((b) => b.name !== "@base-ui/react")
        ),
        "jsx-a11y/label-has-associated-control": "off",
      },
    },
    {
      files: ["apps/**/*.{ts,tsx}"],
      rules: {
        "rs/no-restricted-syntax": restrictedSyntax(appSyntax),
        "no-restricted-imports": restrictedImports(appImportBans),
      },
    },
    {
      // The docs site is English only, has no [locale] routing and its examples are literal UI: skip the
      // locale-message rules and the next-intl navigation bans; keep the design-syntax and UI import bans.
      files: ["apps/docs/**/*.{ts,tsx}"],
      rules: {
        "rs/no-restricted-syntax": restrictedSyntax(designSyntax),
        "no-restricted-imports": restrictedImports(uiImportBans),
      },
    },
    {
      // Keycloak message strings carry HTML; its login pages focus the first field; the scripts print.
      files: ["apps/keycloak-theme/**"],
      rules: {
        "react/no-danger": "off",
        "jsx-a11y/no-autofocus": "off",
        "eslint/no-console": "off",
        "typescript/switch-exhaustiveness-check": "off",
      },
    },
    {
      files: ["**/*.test.{ts,tsx}", "**/__tests__/**", "**/e2e/**"],
      plugins: ["vitest"],
      rules: {
        "rs/no-restricted-syntax": "off",
        "eslint/no-await-in-loop": "off",
        "typescript/unbound-method": "off",
        "vitest/require-mock-type-parameters": "off",
        "vitest/require-to-throw-message": "off",
        "typescript/no-non-null-assertion": "off",
        "typescript/no-explicit-any": "off",
      },
    },
  ],
})
