/** Dotted key paths of one catalog, for tests that compare languages. */
export async function messageKeys(
  locale: string,
  namespace: string
): Promise<string[]> {
  const catalog = (await import(`../../messages/${locale}/${namespace}.json`))
    .default as Record<string, unknown>
  const walk = (value: unknown, prefix: string): string[] =>
    typeof value === "object" && value !== null
      ? Object.entries(value).flatMap(([k, v]) =>
          walk(v, prefix ? `${prefix}.${k}` : k)
        )
      : [prefix]
  return walk(catalog, "")
}
