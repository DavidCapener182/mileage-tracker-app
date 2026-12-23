export const getClaimMonthDateRange = (monthKey: string) => {
  const parsed = new Date(`${monthKey}-01T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return null
  const year = parsed.getFullYear()
  const monthIndex = parsed.getMonth()
  const start = new Date(year, monthIndex - 1, 21)
  const end = new Date(year, monthIndex, 21)
  const toDateKey = (value: Date) => {
    const month = `${value.getMonth() + 1}`.padStart(2, "0")
    const day = `${value.getDate()}`.padStart(2, "0")
    return `${value.getFullYear()}-${month}-${day}`
  }
  return { start: toDateKey(start), end: toDateKey(end) }
}

export const getClaimMonthRangeLabel = (monthKey: string, separator = " – ") => {
  const range = getClaimMonthDateRange(monthKey)
  if (!range) return ""
  const formatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })
  return `${formatter.format(new Date(`${range.start}T00:00:00`))}${separator}${formatter.format(new Date(`${range.end}T00:00:00`))}`
}

export const getMonthLabel = (monthKey: string) => {
  const parsed = new Date(`${monthKey}-01T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return monthKey
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(parsed)
}

export const isDateInClaimMonth = (dateValue: string | undefined, monthKey: string) => {
  if (!dateValue) return false
  const range = getClaimMonthDateRange(monthKey)
  if (!range) return false
  return dateValue >= range.start && dateValue <= range.end
}

const getLocalMonthKey = (value: Date) => {
  const year = value.getFullYear()
  const month = `${value.getMonth() + 1}`.padStart(2, "0")
  return `${year}-${month}`
}

export const getClaimMonthKeyForDate = (dateValue: string) => {
  const parsed = new Date(`${dateValue}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateValue.slice(0, 7)
  if (parsed.getDate() > 21) {
    // Set the day as well so 29–31 January cannot roll through February.
    parsed.setMonth(parsed.getMonth() + 1, 1)
  }
  return getLocalMonthKey(parsed)
}

export const shiftMonth = (monthKey: string, offset: number) => {
  const parsed = new Date(`${monthKey}-01T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return monthKey
  parsed.setMonth(parsed.getMonth() + offset)
  return getLocalMonthKey(parsed)
}

export const getTodayLocalDate = () => {
  const now = new Date()
  const timezoneOffset = now.getTimezoneOffset() * 60000
  return new Date(now.getTime() - timezoneOffset).toISOString().slice(0, 10)
}

export const getCurrentClaimMonthKey = () => getClaimMonthKeyForDate(getTodayLocalDate())
