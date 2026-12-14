/**
 * Number and date formatting with the active locale (`useLocale()` / `getLocale()`), never a literal one.
 * Dates use UTC so the server render and hydration agree (docs/06-internationalization.md).
 */
export function formatMoney(
  locale: string,
  amountCents: number,
  currency: string
): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(
    amountCents / 100
  )
}

export function formatDate(locale: string, iso: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(iso))
}
