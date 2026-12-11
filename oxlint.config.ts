import { defineConfig } from "oxlint"

import {
  appImportBans,
  appSyntax,
  designSyntax,
  uiImportBans,
} from "./lint/design-system.mjs"

const restrictedSyntax = (selectors: unknown[]) =>
  ["error", ...selectors] as never
const restrictedImports = (paths: unknown[], patterns: unknown[] = []) =>
  ["error", { paths, patterns }] as never

// docs/data-fetching.md §5.1: every "use cache" scope calls cacheLife.
const cacheLifeSyntax = {
  selector:
    ":function:has(ExpressionStatement[directive=/^use cache/]):not(:has(CallExpression[callee.name='cacheLife']))",
  message:
    'Always call cacheLife() with "use cache" (docs/data-fetching.md §5.1).',
}
const dashboardSyntax = [...appSyntax, cacheLifeSyntax]
// A rule that flags the whole file (a missing directive, a forbidden file name).
const fileRule = (selector: string, message: string) =>
  restrictedSyntax([...dashboardSyntax, { selector, message }])

// docs/project-structure.md §4: dependency direction. An override replaces the options of the rule, so each
// block below repeats appImportBans and the patterns it inherits.
const featureLayers = [
  {
    group: ["@/app", "@/app/**"],
    message: "features/ must not import from app/.",
  },
  {
    group: ["@/features", "@/features/**"],
    message:
      "Features must not import other features. Compose them in app/, and use relative imports inside a feature.",
  },
  {
    // Only the DAL and lib/env read secrets (docs/data-fetching.md §2); a feature asks the DAL.
    group: ["@/lib/env", "@/lib/env/**"],
    message: "Features never read secrets: get them from @/lib/dal.",
  },
]
const serverOnlyModules = [
  "**/server",
  "**/server.*",
  "**/queries",
  "@/lib/dal",
  "@/lib/http",
  "@/lib/auth",
  "@/lib/env",
  "@workspace/auth/server",
]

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
      // Vendored shadcn output (`shadcn add`): kept close to upstream so updates diff cleanly, so the
      // style rules aimed at hand-written code are off here. Correctness rules stay on.
      files: [
        "packages/ui/src/components/**/*.tsx",
        "packages/ui/src/hooks/**/*.ts",
        "packages/ui/src/lib/highlighter.tsx",
      ],
      rules: {
        "no-shadow": "off",
        eqeqeq: "off",
        "no-underscore-dangle": "off",
        "react/no-array-index-key": "off",
        "react/no-unstable-nested-components": "off",
        "react/jsx-no-constructed-context-values": "off",
        "react/no-object-type-as-default-prop": "off",
        "react/hook-use-state": "off",
        "react/no-danger": "off",
        "react/button-has-type": "off",
        "react/set-state-in-effect": "off",
        "typescript/restrict-template-expressions": "off",
        "typescript/no-unnecessary-type-assertion": "off",
        "typescript/consistent-return": "off",
        "promise/always-return": "off",
        "jsx-a11y/prefer-tag-over-role": "off",
        // Click-to-focus on the input-group wrapper and a focusable scroll region in code-block.
        "jsx-a11y/no-noninteractive-element-interactions": "off",
        "jsx-a11y/click-events-have-key-events": "off",
        "jsx-a11y/no-noninteractive-tabindex": "off",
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
      // Registry examples are the source that `shadcn add` copies into other projects: their sample
      // text stays literal and language-neutral. Everything else in apps/docs keeps the app rules.
      files: ["apps/docs/registry/examples/**/*.tsx"],
      rules: {
        "rs/no-restricted-syntax": restrictedSyntax(designSyntax),
      },
    },
    {
      files: ["apps/dashboard/**/*.{ts,tsx}"],
      rules: { "rs/no-restricted-syntax": restrictedSyntax(dashboardSyntax) },
    },
    {
      // global-error replaces the root layout: no messages provider there, so its copy is fixed.
      files: ["apps/dashboard/app/global-error.tsx"],
      rules: { "rs/no-restricted-syntax": restrictedSyntax(designSyntax) },
    },
    {
      files: [
        "apps/dashboard/features/*/server.ts",
        "apps/dashboard/features/*/queries.ts",
      ],
      rules: {
        "rs/no-restricted-syntax": fileRule(
          "Program:not(:has(ImportDeclaration[source.value='server-only']))",
          'server.ts and queries.ts start with import "server-only" (docs/adding-a-feature.md).'
        ),
      },
    },
    {
      files: ["apps/dashboard/features/*/actions.ts"],
      rules: {
        "rs/no-restricted-syntax": fileRule(
          "Program:not(:has(> ExpressionStatement[directive='use server']))",
          'actions.ts starts with "use server" (docs/adding-a-feature.md).'
        ),
      },
    },
    {
      files: ["apps/dashboard/**/index.{ts,tsx}"],
      rules: {
        "rs/no-restricted-syntax": fileRule(
          "Program",
          "No barrel index.ts: import the file you need (apps/dashboard/features/README.md)."
        ),
      },
    },
    {
      files: ["apps/dashboard/features/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-imports": restrictedImports(
          appImportBans,
          featureLayers
        ),
      },
    },
    {
      // Declared after the block above so this set replaces it for components/.
      files: ["apps/dashboard/features/*/components/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-imports": restrictedImports(appImportBans, [
          ...featureLayers,
          {
            group: serverOnlyModules,
            message:
              "Feature components must not import server-only modules (server, queries, dal, http, auth, env).",
          },
        ]),
      },
    },
    {
      files: [
        "apps/dashboard/app/**/page.tsx",
        "apps/dashboard/app/**/layout.tsx",
      ],
      rules: {
        "no-restricted-imports": restrictedImports(appImportBans, [
          {
            group: ["@/features/*/server", "@/features/*/server.*"],
            message:
              "Pages never import server.ts: read through the feature's queries.ts (docs/adding-a-feature.md §7).",
          },
        ]),
      },
    },
    {
      // App shell components may be client components.
      files: ["apps/dashboard/components/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-imports": restrictedImports(appImportBans, [
          {
            group: serverOnlyModules.filter((g) => g.startsWith("@")),
            message:
              "Shared components must not import server-only modules (dal, http, auth, env).",
          },
        ]),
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
