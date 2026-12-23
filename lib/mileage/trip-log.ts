import type { EntryStatus, TrackerEntry, VisitFilter } from "./types"

export const ENTRY_STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "paid", label: "Paid" },
] as const

export const VISIT_FILTER_OPTIONS = [
  { value: "all", label: "All visits" },
  { value: "footasylum", label: "Footasylum" },
  { value: "tfs", label: "TFS" },
] as const

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "miles", label: "Most miles" },
  { value: "claim", label: "Highest claim" },
] as const

export interface TripFilters {
  visit: VisitFilter
  status: EntryStatus | "all"
  missingPostcode: boolean
  search: string
  order: (typeof SORT_OPTIONS)[number]["value"]
}

export const DEFAULT_FILTERS: TripFilters = {
  visit: "all",
  status: "all",
  missingPostcode: false,
  search: "",
  order: "newest",
}

export const normalizeLocationName = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")

type Route = Pick<
  TrackerEntry,
  | "startPoint"
  | "stop1"
  | "stop2"
  | "stop3"
  | "stop4"
  | "finishPoint"
  | "startPostcode"
  | "stop1Postcode"
  | "stop2Postcode"
  | "stop3Postcode"
  | "stop4Postcode"
  | "finishPostcode"
>

export const getEntryRoutePostcodes = (entry: Route) =>
  [
    { point: entry.startPoint, postcode: entry.startPostcode },
    { point: entry.stop1, postcode: entry.stop1Postcode },
    { point: entry.stop2, postcode: entry.stop2Postcode },
    { point: entry.stop3, postcode: entry.stop3Postcode },
    { point: entry.stop4, postcode: entry.stop4Postcode },
    { point: entry.finishPoint, postcode: entry.finishPostcode },
  ].filter((item): item is { point: string; postcode: string | undefined } => !!item.point)

export function hasMatchingTrip(entries: TrackerEntry[], trip: Route & { date: string; totalMiles: string }) {
  if (!trip.date || !trip.startPoint || !trip.finishPoint || !trip.totalMiles) return false
  const points = getEntryRoutePostcodes(trip)
  return entries.some((entry) => {
    if (entry.date !== trip.date || Number(entry.totalMiles) !== Number(trip.totalMiles)) return false
    const saved = getEntryRoutePostcodes(entry)
    return (
      points.length === saved.length &&
      points.every(({ point, postcode }, index) => {
        const existing = saved[index]
        return (
          point.trim().toLowerCase() === existing.point.trim().toLowerCase() &&
          (!postcode ||
            !existing.postcode ||
            normalizeLocationName(postcode) === normalizeLocationName(existing.postcode))
        )
      })
    )
  })
}

export const hasMissingPostcode = (entry: TrackerEntry) =>
  getEntryRoutePostcodes(entry).some(({ postcode }) => !postcode?.trim())

const getEntrySearchText = (entry: TrackerEntry) =>
  [
    entry.startPoint,
    entry.stop1,
    entry.stop2,
    entry.stop3,
    entry.stop4,
    entry.finishPoint,
    entry.clientsVisited,
    entry.description,
    entry.comments,
  ]
    .filter(Boolean)
    .join(" ")

// Keep the visit classification used for all three workbook sheets independent of list searches.
export const entryMatchesVisitFilter = (entry: TrackerEntry, filter: VisitFilter) => {
  if (filter === "all") return true
  const searchText = getEntrySearchText(entry)
  const normalized = normalizeLocationName(searchText)
  if (filter === "footasylum") return normalized.includes("footasylum")
  return /\bTFS\b/i.test(searchText) || normalized.includes("thefragranceshop")
}

function matchesSearch(entry: TrackerEntry, words: string[]) {
  if (!words.length) return true
  const postcodes = getEntryRoutePostcodes(entry).map(({ postcode }) => postcode?.replace(/\s/g, ""))
  const text = [getEntrySearchText(entry), ...postcodes, entry.date].join(" ").toLowerCase()
  return words.every((word) => text.includes(word))
}

export function getTripLog(monthEntries: TrackerEntry[], filters: TripFilters) {
  const words = filters.search.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const exportEntries = monthEntries.filter(
    (entry) => filters.status === "all" || (entry.status || "draft") === filters.status,
  )
  const matches = exportEntries.filter(
    (entry) => (!filters.missingPostcode || hasMissingPostcode(entry)) && matchesSearch(entry, words),
  )
  const visits = VISIT_FILTER_OPTIONS.map((option) => ({
    ...option,
    count: matches.filter((entry) => entryMatchesVisitFilter(entry, option.value)).length,
  }))
  const visible = matches.filter((entry) => entryMatchesVisitFilter(entry, filters.visit))

  visible.sort((a, b) => {
    if (filters.order === "miles") return Number(b.totalMiles) - Number(a.totalMiles)
    if (filters.order === "claim") return Number(b.totalClaim) - Number(a.totalClaim)
    const byDate = a.date.localeCompare(b.date) || (a.createdat || "").localeCompare(b.createdat || "")
    return filters.order === "oldest" ? byDate : -byDate
  })

  return { visible, visits, exportEntries }
}

export function getRecentTemplates(entries: TrackerEntry[]) {
  const seen = new Set<string>()
  return entries
    .filter((entry) => entry.startPoint && entry.finishPoint)
    .filter((entry) => {
      const key = getEntryRoutePostcodes(entry)
        .map(({ point }) => point)
        .join("|")
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 4)
}
