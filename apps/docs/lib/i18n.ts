import { defineI18n } from "fumadocs-core/i18n"

// English is served without a prefix, Vietnamese under `/vi`.
// A page without a `.vi.mdx` twin falls back to the English file.
export const i18n = defineI18n({
  languages: ["en", "vi"],
  defaultLanguage: "en",
  hideLocale: "default-locale",
  parser: "dot",
})
