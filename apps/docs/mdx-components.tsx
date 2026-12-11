import defaultMdxComponents from "fumadocs-ui/mdx"
import type { MDXComponents } from "mdx/types"

import { ComponentPreview } from "@/components/component-preview"
import { repoUrl } from "@/lib/site"
import { source } from "@/lib/source"

type Page = NonNullable<ReturnType<typeof source.getPage>>

export function getMdxComponents(page: Page, locale: string): MDXComponents {
  return {
    ...defaultMdxComponents,
    // `data-fetching.md` becomes a page link; `../apps/x` has no page and opens in the repository.
    a: ({ href, ...props }) => {
      const to = href && source.resolveHref(href, page)
      return (
        <defaultMdxComponents.a
          {...props}
          href={
            to?.startsWith("../")
              ? `${repoUrl}/blob/main/${to.replace(/^(\.\.\/)+/, "")}`
              : to
          }
        />
      )
    },
    ComponentPreview: (props: { name: "login-form" }) => (
      <ComponentPreview {...props} locale={locale} />
    ),
  }
}
