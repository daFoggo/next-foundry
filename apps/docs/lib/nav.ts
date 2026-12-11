import type { Node } from "fumadocs-core/page-tree"
import { getTranslations } from "next-intl/server"

import { engineeringSource, contentSource, groups } from "@/lib/source"

export interface NavPage {
  title: string
  url: string
}
/** A titled run of pages; `url` is its index page, when it has one. */
export interface NavGroup {
  title?: string
  url?: string
  pages: NavPage[]
}
export interface NavSection {
  title: string
  url: string
  groups: NavGroup[]
}

const pagesOf = (nodes: Node[]): NavPage[] =>
  nodes.flatMap((node) =>
    node.type === "page" ? [{ title: node.name as string, url: node.url }] : []
  )

/** The four sections of the sidebar, from the content tree plus the engineering pages. */
export async function getNav(locale: string): Promise<NavSection[]> {
  const t = await getTranslations("nav.groups")
  const engineering = pagesOf(engineeringSource.getPageTree(locale).children)
  const bodies = new Map(
    engineeringSource
      .getPages(locale)
      .map((page) => [page.url, page.data.group])
  )

  const engineeringGroups = (): NavGroup[] =>
    groups.map((group) => ({
      title: t(group),
      pages: engineering.filter((page) => bodies.get(page.url) === group),
    }))

  return contentSource.getPageTree(locale).children.flatMap((node) => {
    // A folder with only an index page is a page node in the tree.
    if (node.type === "page") {
      return [
        {
          title: node.name as string,
          url: node.url,
          groups: node.url === "/engineering" ? engineeringGroups() : [],
        },
      ]
    }
    if (node.type !== "folder" || !node.index) return []
    const own = node.children.filter((child) => child !== node.index)
    const folders = own.flatMap((child) =>
      child.type === "folder" && child.index
        ? [
            {
              title: child.name as string,
              url: child.index.url,
              pages: pagesOf(child.children).filter(
                (page) => page.url !== child.index?.url
              ),
            },
          ]
        : []
    )
    const loose = pagesOf(own)
    return [
      {
        title: node.name as string,
        url: node.index.url,
        groups: [...(loose.length ? [{ pages: loose }] : []), ...folders],
      },
    ]
  })
}

export interface Crumb {
  title: string
  url?: string
}

/** Section, then group, then the page itself; the current page has no link. */
export function getCrumbs(nav: NavSection[], url: string): Crumb[] {
  for (const section of nav) {
    if (section.url === url) return [{ title: section.title }]
    for (const group of section.groups) {
      if (group.url === url) {
        return [
          { title: section.title, url: section.url },
          { title: group.title ?? "" },
        ]
      }
      const page = group.pages.find((item) => item.url === url)
      if (page) {
        return [
          { title: section.title, url: section.url },
          ...(group.title ? [{ title: group.title, url: group.url }] : []),
          { title: page.title },
        ]
      }
    }
  }
  return []
}
