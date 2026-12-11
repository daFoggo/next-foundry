import Link from "next/link"
import type { Node, Root } from "fumadocs-core/page-tree"

import { MobileNav, type NavLink } from "@/components/mobile-nav"
import { NavTree } from "@/components/nav-tree"
import { Search } from "@/components/search"
import { ThemeToggle } from "@/components/theme-toggle"
import { cn } from "@workspace/ui/lib/utils"

const sections = [
  { name: "Components", url: "/docs/components" },
  { name: "Cookbook", url: "/docs/cookbook" },
  { name: "Standards", url: "/standards" },
]

function flatten(nodes: Node[]): NavLink[] {
  return nodes.flatMap((node): NavLink[] => {
    if (node.type === "page") {
      return [{ name: node.name as string, url: node.url }]
    }
    if (node.type === "folder") {
      return [
        ...(node.index
          ? [{ name: node.index.name as string, url: node.index.url }]
          : []),
        ...flatten(node.children),
      ]
    }
    return []
  })
}

export function DocShell({
  tree,
  children,
  className,
}: {
  tree: Root
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className="min-h-svh">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-4 px-4">
          <MobileNav links={[...sections, ...flatten(tree.children)]} />
          <Link href="/" className="font-semibold">
            next-foundry
          </Link>
          <nav className="hidden items-center gap-4 text-sm md:flex">
            {sections.map((section) => (
              <Link
                key={section.url}
                href={section.url}
                className="text-muted-foreground hover:text-foreground"
              >
                {section.name}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex flex-1 items-center justify-end gap-2">
            <Search />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-screen-2xl px-4">
        <aside className="sticky top-14 hidden h-svh w-64 shrink-0 overflow-y-auto py-6 pr-4 md:block">
          <NavTree nodes={tree.children} />
        </aside>
        <main className={cn("min-w-0 flex-1 py-8 md:px-8", className)}>
          {children}
        </main>
      </div>
    </div>
  )
}
