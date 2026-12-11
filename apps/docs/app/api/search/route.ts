import { createSearchAPI } from "fumadocs-core/search/server"

import { contentSource, standardsSource } from "@/lib/source"

const pages = [...contentSource.getPages(), ...standardsSource.getPages()]

export const { GET } = createSearchAPI("advanced", {
  indexes: () =>
    Promise.all(
      pages.map(async (page) => ({
        id: page.url,
        title: page.data.title ?? page.url,
        description: page.data.description,
        url: page.url,
        structuredData: await page.data.structuredData(),
      }))
    ),
})
