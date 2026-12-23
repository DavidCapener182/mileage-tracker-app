const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 2 })
const miles = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const dates = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })

export function formatCurrency(value: number | string, locale = "en-GB") {
  const formatter =
    locale === "en-GB" ? pounds : new Intl.NumberFormat(locale, { style: "currency", currency: "GBP" })
  return formatter.format(Number.parseFloat(String(value)) || 0)
}

export const formatMileage = (value: number | string) => miles.format(Number.parseFloat(String(value)) || 0)
export const formatMiles = (value: number | string) => `${formatMileage(value)} mi`

export function formatDate(value: string) {
  const parsed = new Date(`${value}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? value : dates.format(parsed)
}
