export type EntryStatus = "draft" | "submitted" | "paid"
export type VisitFilter = "all" | "footasylum" | "tfs"

export interface TrackerLocation {
  id: string
  name: string
  address: string
  city: string
  postcode: string
  category: string
}

export interface SavedRoute {
  id: string
  from: string
  to: string
  distance: string
}

export interface TrackerEntry {
  id: string
  date: string
  startPoint: string
  startPostcode?: string
  stop1?: string
  stop1Postcode?: string
  stop2?: string
  stop2Postcode?: string
  stop3?: string
  stop3Postcode?: string
  stop4?: string
  stop4Postcode?: string
  finishPoint: string
  finishPostcode?: string
  clientsVisited?: string
  description?: string
  totalMiles: string
  claimRate: string
  chargeRate: string
  totalClaim: string
  totalCharge: string
  comments?: string
  status?: EntryStatus
  createdat: string
}

export interface QuickTripDraft {
  trip: {
    date: string
    startPoint: string
    startPostcode?: string
    stop1: string
    stop1Postcode?: string
    stop2: string
    stop2Postcode?: string
    stop3: string
    stop3Postcode?: string
    stop4: string
    stop4Postcode?: string
    finishPoint: string
    finishPostcode?: string
    clientsVisited: string
    description: string
  }
  confidence: "high" | "medium" | "low"
  unmatchedPlaces: string[]
  adhocLocations: string[]
  distance: {
    legs: Array<{
      from: string
      to: string
      distance: string
      source: "saved_route" | "google_maps" | "missing"
      error?: string
    }>
    missingLegs: string[]
    totalMiles: string
  }
  metadata: {
    usedGoogleMaps: boolean
    mapsApiConfigured?: boolean
    resolvedAddresses?: Record<string, string>
  }
}
