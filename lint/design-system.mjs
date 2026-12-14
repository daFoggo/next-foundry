/**
 * The docs' rules that a machine can check, so an agent or a person cannot miss them:
 * no arbitrary Tailwind values and no `dark:` color pairs (docs/01-project-structure.md, UI section),
 * no client data library (docs/05-data-fetching.md §3), locale-aware navigation and no hardcoded UI text
 * (docs/06-internationalization.md).
 * A deliberate exception gets `// oxlint-disable-next-line <rule> -- <reason with its doc>`.
 */

// Strings that hold Tailwind classes: className-like props and the class helpers.
const CLASS_SCOPE =
  ":matches(JSXAttribute[name.name=/[cC]lassName$/], CallExpression[callee.name=/^(cn|cva|clsx)$/])"

const CLASS_BANS = [
  // `-[...]` is a value (`mt-[54px]`, `bg-[#123]/50`) unless a variant follows: `data-[state=open]:` or the
  // named-group form `group-data-[state=open]/item:`.
  [
    /-\[[^\]]*\](?!:|\/[\w-]+:)/,
    "No arbitrary Tailwind values: use the nearest default step.",
  ],
  [
    /(^|[\s:])dark:(bg|text|border|ring|outline|fill|stroke|from|via|to|divide|decoration|caret|accent|placeholder)-/,
    "Style through the theme tokens, not dark: color pairs; both themes come from globals.css.",
  ],
]

/** UI code: apps and packages/ui. */
export const designSyntax = CLASS_BANS.flatMap(([re, message]) => [
  { selector: `${CLASS_SCOPE} Literal[value=${re}]`, message },
  { selector: `${CLASS_SCOPE} TemplateElement[value.raw=${re}]`, message },
])

const TEXT_MESSAGE =
  "No hardcoded UI text: add it to messages/<locale>/<namespace>.json and use useTranslations/getTranslations (docs/06-internationalization.md)."
const LOCALE_MESSAGE =
  "Format with the current locale (useLocale()/getLocale()), never a hardcoded one (docs/06-internationalization.md)."

/** Apps only: UI text comes from messages, numbers and dates format with the current locale. */
export const appSyntax = [
  ...designSyntax,
  { selector: "JSXText[value=/\\p{L}{3,}/u]", message: TEXT_MESSAGE },
  {
    selector:
      "JSXAttribute[name.name=/^(aria-label|placeholder|title|alt|label|description)$/] > Literal[value=/\\p{L}{3,}/u]",
    message: TEXT_MESSAGE,
  },
  {
    selector:
      "NewExpression[callee.object.name='Intl'][arguments.0.type='Literal']",
    message: LOCALE_MESSAGE,
  },
  {
    selector:
      "CallExpression[callee.property.name=/^toLocale(Date|Time)?String$/][arguments.0.type='Literal']",
    message: LOCALE_MESSAGE,
  },
]

const ICONS = {
  name: "@tabler/icons-react",
  message: "One icon library: lucide-react.",
}
const DATA = (name) => ({
  name,
  message:
    "Server-first: read in Server Components, write in Server Actions (docs/05-data-fetching.md §3).",
})

/** Everywhere with UI code. */
export const uiImportBans = [
  ICONS,
  { ...ICONS, name: "react-icons" },
  DATA("@tanstack/react-query"),
  DATA("swr"),
  {
    name: "@base-ui/react",
    message:
      "Primitives are imported only inside packages/ui; use @workspace/ui/components/*.",
  },
]

/** Apps, which route through next-intl. */
export const appImportBans = [
  ...uiImportBans,
  {
    name: "next/link",
    message:
      "Use Link from @/i18n/navigation; next/link drops the locale prefix (docs/06-internationalization.md).",
  },
  {
    name: "next/navigation",
    importNames: ["redirect", "permanentRedirect", "usePathname", "useRouter"],
    message:
      "Use @/i18n/navigation; next/navigation drops the locale prefix. External URLs and route handlers outside [locale] are the exception (docs/06-internationalization.md).",
  },
]
