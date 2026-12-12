import { describe, expect, it } from "vitest"

import { NAMESPACES } from "../namespaces"

async function keys(locale: string, namespace: string): Promise<string[]> {
  const catalog = (await import(`../../messages/${locale}/${namespace}.json`))
    .default as Record<string, unknown>
  const walk = (value: unknown, prefix: string): string[] =>
    typeof value === "object" && value !== null
      ? Object.entries(value).flatMap(([k, v]) =>
          walk(v, prefix ? `${prefix}.${k}` : k)
        )
      : [prefix]
  return walk(catalog, "").toSorted()
}

describe("message catalogs", () => {
  it.each(NAMESPACES)(
    "%s has the same keys in en and vi",
    async (namespace) => {
      expect(await keys("vi", namespace)).toEqual(await keys("en", namespace))
    }
  )
})
