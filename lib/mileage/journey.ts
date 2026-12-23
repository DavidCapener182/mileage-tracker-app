import { claimForMiles, parseClaimRate } from "./claim-rate"
import type { EntryStatus, SavedRoute, TrackerEntry } from "./types"

export const STOPS = ["stop1", "stop2", "stop3", "stop4"] as const
export const POINTS = ["startPoint", ...STOPS, "finishPoint"] as const
export type Point = (typeof POINTS)[number]
export const POSTCODE_FIELDS = {
  startPoint: "startPostcode",
  stop1: "stop1Postcode",
  stop2: "stop2Postcode",
  stop3: "stop3Postcode",
  stop4: "stop4Postcode",
  finishPoint: "finishPostcode",
} as const

export type Journey = Required<Omit<TrackerEntry, "id" | "createdat" | "comments" | "totalClaim" | "totalCharge">>
export type LegDistance = { from: string; to: string; distance: string }

export function createJourney(
  trip: Partial<Journey>,
  defaults: { date: string; claimRate: string; chargeRate: string; status: EntryStatus },
  postcodeForLocation?: (name: string) => string,
): Journey {
  const journey: Journey = {
    ...defaults,
    startPoint: "",
    startPostcode: "",
    stop1: "",
    stop1Postcode: "",
    stop2: "",
    stop2Postcode: "",
    stop3: "",
    stop3Postcode: "",
    stop4: "",
    stop4Postcode: "",
    finishPoint: "",
    finishPostcode: "",
    clientsVisited: trip.clientsVisited || "",
    description: trip.description || "",
    totalMiles: trip.totalMiles || "",
  }

  for (const key of POINTS) {
    const postcode = POSTCODE_FIELDS[key]
    journey[key] = trip[key] || ""
    journey[postcode] = trip[postcode] || (journey[key] && postcodeForLocation?.(journey[key])) || ""
  }
  return journey
}

export function getLegs(journey: Journey) {
  const points = POINTS.map((key) => journey[key]).filter(Boolean)
  return points.slice(1).map((to, index) => ({ from: points[index], to }))
}

export function savedDistance(routes: SavedRoute[], from: string, to: string) {
  return routes.find(
    (route) => (route.from === from && route.to === to) || (route.from === to && route.to === from),
  )?.distance
}

export function resolveLegs(journey: Journey, routes: SavedRoute[], previous: LegDistance[] = []): LegDistance[] {
  return getLegs(journey).map(({ from, to }, index) => {
    // Preserve a manual or Maps distance only while its endpoints still match.
    const prior = previous[index]
    if (prior?.from === from && prior.to === to) return prior
    return { from, to, distance: savedDistance(routes, from, to) || "" }
  })
}

export function legTotal(legs: LegDistance[]) {
  // A known subtotal is not the distance of an incomplete journey.
  if (legs.some(({ distance }) => !distance)) return ""
  const total = legs.reduce((sum, leg) => sum + (Number.parseFloat(leg.distance) || 0), 0)
  return total > 0 ? String(Number(total.toFixed(8))) : ""
}

export function stopCount(journey: Journey) {
  return STOPS.reduce((count, field, index) => (journey[field] ? index + 1 : count), 0)
}

export function addReturnLeg(journey: Journey) {
  const stop = STOPS[stopCount(journey)]
  if (!stop || !journey.startPoint || !journey.finishPoint || journey.startPoint === journey.finishPoint)
    return journey
  return {
    ...journey,
    [stop]: journey.finishPoint,
    [POSTCODE_FIELDS[stop]]: journey.finishPostcode,
    finishPoint: journey.startPoint,
    finishPostcode: journey.startPostcode,
  }
}

export function milesForClaimAmount(claimAmount: string, claimRate: string) {
  const parsedClaim = Number.parseFloat(claimAmount)
  const parsedRate = parseClaimRate(claimRate)
  if (!Number.isFinite(parsedClaim) || parsedClaim < 0 || parsedRate === null || parsedRate <= 0) return null
  return (parsedClaim / parsedRate).toFixed(2)
}

export function tripAmounts(journey: Journey) {
  const miles = Number.parseFloat(journey.totalMiles || "0")
  return {
    totalClaim: claimForMiles(journey.totalMiles, journey.claimRate),
    totalCharge: (miles * Number.parseFloat(journey.chargeRate || "0")).toFixed(2),
  }
}
