import { MapPin, Plus, Route, SearchX } from "lucide-react"
import { Button } from "./controls"

export function EmptyState({
  hasTrips,
  hasLocations,
  onClear,
  onAdd,
  onLocations,
}: {
  hasTrips: boolean
  hasLocations: boolean
  onClear: () => void
  onAdd: () => void
  onLocations: () => void
}) {
  const Icon = hasTrips ? SearchX : Route
  return (
    <div className="flex flex-col items-center gap-2 border-t px-5 py-12 text-center">
      <Icon className="mb-2 size-8 text-pine" aria-hidden />
      <h2 className="section-title">{hasTrips ? "No matching trips" : "No trips this period"}</h2>
      <p className="max-w-sm text-sm text-subtle">
        {hasTrips
          ? "Try another search or clear the filters."
          : hasLocations
            ? "Add a trip or pick a different claim period."
            : "Save at least two locations to start logging trips."}
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {hasTrips ? (
          <Button variant="secondary" onClick={onClear}>
            Clear filters
          </Button>
        ) : (
          <>
            {hasLocations && (
              <Button onClick={onAdd}>
                <Plus /> Add first trip
              </Button>
            )}
            <Button variant={hasLocations ? "secondary" : "primary"} onClick={onLocations}>
              <MapPin /> Manage locations
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
