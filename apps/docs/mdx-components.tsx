import type { MDXComponents } from "mdx/types"

import { ComponentPreview } from "@/components/component-preview"
import { cn } from "@workspace/ui/lib/utils"
import { Link } from "@/i18n/navigation"
import { repoUrl } from "@/lib/site"

// Engineering pages link to sibling files (`data-fetching.md#anchor`): route them to /engineering.
// Files outside docs/ (`../apps/x/README.md`) have no page here: open them in the repository.
function resolveHref(href: string) {
  const sibling = /^(?:\.\/)?([\w-]+)\.md(#.*)?$/.exec(href)
  if (sibling) {
    return `/engineering/${sibling[1]}${sibling[2] ?? ""}`
  }
  const repoFile = /^\.\.\/(.+)$/.exec(href)
  return repoFile ? `${repoUrl}/blob/main/${repoFile[1]}` : href
}

const isExternal = (href: string) => /^[a-z][a-z\d+.-]*:/i.test(href)

export function getMdxComponents(): MDXComponents {
  return {
    ComponentPreview,
    h1: ({ className, children, ...props }) => (
      <h1
        className={cn("mt-2 text-3xl font-semibold tracking-tight", className)}
        {...props}
      >
        {children}
      </h1>
    ),
    h2: ({ className, children, ...props }) => (
      <h2
        className={cn(
          "mt-10 scroll-mt-20 border-b pb-2 text-2xl font-semibold tracking-tight",
          className
        )}
        {...props}
      >
        {children}
      </h2>
    ),
    h3: ({ className, children, ...props }) => (
      <h3
        className={cn("mt-8 scroll-mt-20 text-xl font-semibold", className)}
        {...props}
      >
        {children}
      </h3>
    ),
    h4: ({ className, children, ...props }) => (
      <h4
        className={cn("mt-6 scroll-mt-20 text-lg font-semibold", className)}
        {...props}
      >
        {children}
      </h4>
    ),
    p: ({ className, ...props }) => (
      <p className={cn("mt-4 leading-7", className)} {...props} />
    ),
    a: ({ href = "#", className, children, ...props }) => {
      const target = resolveHref(href)
      const classes = cn("font-medium underline underline-offset-4", className)
      return isExternal(target) ? (
        <a href={target} className={classes} {...props}>
          {children}
        </a>
      ) : (
        <Link href={target} className={classes} {...props}>
          {children}
        </Link>
      )
    },
    ul: ({ className, ...props }) => (
      <ul className={cn("mt-4 ml-6 list-disc", className)} {...props} />
    ),
    ol: ({ className, ...props }) => (
      <ol className={cn("mt-4 ml-6 list-decimal", className)} {...props} />
    ),
    li: ({ className, ...props }) => (
      <li className={cn("mt-1.5", className)} {...props} />
    ),
    blockquote: ({ className, ...props }) => (
      <blockquote
        className={cn("mt-4 border-l-2 pl-4 text-muted-foreground", className)}
        {...props}
      />
    ),
    table: ({ className, ...props }) => (
      <div className="mt-4 overflow-x-auto">
        <table className={cn("w-full text-sm", className)} {...props} />
      </div>
    ),
    th: ({ className, ...props }) => (
      <th
        className={cn("border px-3 py-2 text-left font-medium", className)}
        {...props}
      />
    ),
    td: ({ className, ...props }) => (
      <td className={cn("border px-3 py-2", className)} {...props} />
    ),
    pre: ({ className, ...props }) => (
      <pre
        className={cn(
          "mt-4 overflow-x-auto rounded-lg border bg-code p-4 text-sm text-code-foreground",
          className
        )}
        {...props}
      />
    ),
    code: ({ className, ...props }) => (
      <code className={cn("font-mono text-sm", className)} {...props} />
    ),
    hr: (props) => <hr className="my-8" {...props} />,
  }
}
