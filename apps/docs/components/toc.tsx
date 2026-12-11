import type { TOCItemType } from "fumadocs-core/toc"
import { getTranslations } from "next-intl/server"

import { cn } from "@workspace/ui/lib/utils"

export async function Toc({ items }: { items: TOCItemType[] }) {
  if (items.length === 0) {
    return null
  }
  const t = await getTranslations("toc")

  return (
    <aside className="sticky top-14 hidden h-svh w-56 shrink-0 overflow-y-auto py-8 pl-4 xl:block">
      <p className="mb-2 text-sm font-medium">{t("title")}</p>
      <ul className="flex flex-col gap-1.5 text-sm">
        {items.map((item) => (
          <li key={item.url}>
            <a
              href={item.url}
              className={cn(
                "block text-muted-foreground hover:text-foreground",
                item.depth > 2 && "pl-3"
              )}
            >
              {item.title}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}
