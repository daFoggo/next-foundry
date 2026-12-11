"use client"

import { useFetchSearch } from "fumadocs-core/search/client"
import { SearchIcon } from "lucide-react"
import Link from "next/link"

import { Input } from "@workspace/ui/components/input"

export function Search() {
  const { search, onSearchChange, data } = useFetchSearch()
  const items = data?.items.filter((item) => item.type !== "table") ?? []

  return (
    <div className="relative w-full max-w-xs">
      <SearchIcon className="pointer-events-none absolute top-2 left-2 size-4 text-muted-foreground" />
      <Input
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search the docs"
        aria-label="Search the docs"
        className="pl-8"
      />
      {search ? (
        <div className="absolute top-10 z-50 max-h-96 w-full min-w-72 overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md">
          {items.length === 0 ? (
            <p className="p-2 text-sm text-muted-foreground">No results.</p>
          ) : (
            items.map((item) => (
              <Link
                key={item.id}
                href={item.url}
                onClick={() => onSearchChange("")}
                className="block rounded-md px-2 py-1.5 text-sm hover:bg-muted"
              >
                {item.breadcrumbs?.length ? (
                  <span className="block text-xs text-muted-foreground">
                    {item.breadcrumbs.join(" / ")}
                  </span>
                ) : null}
                {item.content}
              </Link>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
