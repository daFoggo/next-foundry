"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { Node } from "fumadocs-core/page-tree"

import { cn } from "@workspace/ui/lib/utils"

function NavNode({ node, pathname }: { node: Node; pathname: string }) {
  if (node.type === "separator") {
    return (
      <p className="mt-4 px-2 text-xs font-medium text-muted-foreground">
        {node.name}
      </p>
    )
  }

  if (node.type === "folder") {
    return (
      <div className="mt-4 flex flex-col gap-1">
        <p className="px-2 text-xs font-medium text-muted-foreground">
          {node.name}
        </p>
        {node.index ? <NavNode node={node.index} pathname={pathname} /> : null}
        {node.children.map((child) => (
          <NavNode
            key={child.$id ?? child.type}
            node={child}
            pathname={pathname}
          />
        ))}
      </div>
    )
  }

  return (
    <Link
      href={node.url}
      className={cn(
        "rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
        pathname === node.url && "bg-muted font-medium text-foreground"
      )}
    >
      {node.name}
    </Link>
  )
}

export function NavTree({ nodes }: { nodes: Node[] }) {
  const pathname = usePathname()

  return (
    <nav className="flex flex-col gap-1">
      {nodes.map((node) => (
        <NavNode key={node.$id ?? node.type} node={node} pathname={pathname} />
      ))}
    </nav>
  )
}
