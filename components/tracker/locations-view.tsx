import { useState, type FormEvent } from "react"
import { ArrowLeftRight, Building2, ChevronDown, House, MapPin, Pencil, Plus, Route, Trash2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "@/hooks/use-toast"
import type { SavedRoute, TrackerLocation as Location } from "@/lib/mileage/types"
import { Button, Input, Modal, SearchBox, Select, useDialogFocus } from "./controls"

const categories = ["Personal", "Office", "Client", "Venue", "Event", "Site"]
const emptyLocation = { name: "", address: "", city: "", postcode: "", category: "Client" }
const emptyRoute = { from: "", to: "", distance: "" }

function displayRoutes(routes: SavedRoute[]) {
  const seen = new Set<string>()
  return routes
    .map((route) => {
      const { from, to } = route
      const swap = to === "Home" || (to === "Office" && from !== "Home")
      return { ...route, displayFrom: swap ? to : from, displayTo: swap ? from : to }
    })
    .filter(({ displayFrom, displayTo }) => {
      const key = `${displayFrom}|${displayTo}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => a.displayFrom.localeCompare(b.displayFrom) || a.displayTo.localeCompare(b.displayTo))
}

export function LocationsView({
  locations,
  savedRoutes,
  onAddLocation,
  onDeleteLocation,
  onAddRoute,
  onUpdateRoute,
  onDeleteRoute,
}: {
  locations: Location[]
  savedRoutes: SavedRoute[]
  onAddLocation: (location: Omit<Location, "id">) => Promise<void>
  onDeleteLocation: (id: string) => Promise<void>
  onAddRoute: (route: Omit<SavedRoute, "id">) => Promise<void>
  onUpdateRoute: (id: string, route: Omit<SavedRoute, "id">) => Promise<void>
  onDeleteRoute: (id: string) => Promise<void>
}) {
  const [showRoutes, setShowRoutes] = useState(false)
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("All")
  const [newLoc, setNewLoc] = useState(emptyLocation)
  const [newRoute, setNewRoute] = useState(emptyRoute)
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [remove, setRemove] = useState<{ name: string; id: string } | null>(null)
  const deleteFocus = useDialogFocus()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const routes = displayRoutes(savedRoutes)
  const search = query.trim().toLowerCase().replace(/\s/g, "")
  const matches = (value: string) => value.toLowerCase().replace(/\s/g, "").includes(search)
  const filteredLocations = locations.filter(
    (loc) =>
      (category === "All" || loc.category === category) &&
      [loc.name, loc.address, loc.city, loc.postcode, loc.category].some((field) => field && matches(field)),
  )
  const filteredRoutes = routes.filter(
    ({ from, to }) => matches(from) || matches(to) || matches(from + to) || matches(to + from),
  )
  const locationOptions = locations.map(({ name, postcode }) => ({
    value: name,
    label: postcode ? `${name} · ${postcode}` : name,
  }))
  const clearFilters = () => {
    setQuery("")
    setCategory("All")
  }
  const selectTab = (routes: boolean) => {
    setShowRoutes(routes)
    clearFilters()
  }
  const start = (route?: SavedRoute) => {
    setNewLoc(emptyLocation)
    setEditingRouteId(route?.id ?? null)
    setNewRoute(route ? { from: route.from, to: route.to, distance: route.distance } : emptyRoute)
    setError("")
    setOpen(true)
  }
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    if (!showRoutes && !newLoc.name.trim()) return setError("Enter a location name.")
    if (showRoutes) {
      const existing = savedRoutes.find(
        (route) =>
          route.id !== editingRouteId &&
          ((route.from === newRoute.from && route.to === newRoute.to) ||
            (route.from === newRoute.to && route.to === newRoute.from)),
      )
      if (existing)
        return setError(
          `Route already exists. ${existing.from} ↔ ${existing.to} (${existing.distance} mi) is saved.`,
        )
    }

    setBusy(true)
    try {
      if (!showRoutes) await onAddLocation({ ...newLoc, name: newLoc.name.trim() })
      else if (editingRouteId) await onUpdateRoute(editingRouteId, newRoute)
      else await onAddRoute(newRoute)
      toast({ title: !showRoutes ? "Location added" : editingRouteId ? "Distance updated" : "Route saved" })
      clearFilters()
      setOpen(false)
    } catch {
      setError("Could not save. Check the details and try again.")
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!remove || busy) return
    setBusy(true)
    try {
      await (showRoutes ? onDeleteRoute : onDeleteLocation)(remove.id)
      toast({ title: showRoutes ? "Route deleted" : "Location deleted" })
      setRemove(null)
    } catch {
      toast({ title: "Could not delete", description: "Please try again.", variant: "destructive" })
    } finally {
      setBusy(false)
    }
  }

  const hasSaved = showRoutes ? routes.length > 0 : locations.length > 0
  const hasMatches = showRoutes ? filteredRoutes.length > 0 : filteredLocations.length > 0

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">
          <span className="sm:hidden">{showRoutes ? "Routes" : "Locations"}</span>
          <span className="hidden sm:inline">Locations &amp; routes</span>
        </h1>
        <Button className="max-sm:px-3" onClick={() => start()}>
          <Plus />
          {showRoutes ? "Add route" : "Add location"}
        </Button>
      </div>
      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Saved places and routes" className="segment">
            <button aria-pressed={!showRoutes} onClick={() => selectTab(false)}>
              Locations <span className="text-xs">{locations.length}</span>
            </button>
            <button aria-pressed={showRoutes} onClick={() => selectTab(true)}>
              Routes <span className="text-xs">{routes.length}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <SearchBox
              label={showRoutes ? "Search routes" : "Search locations"}
              placeholder={showRoutes ? "Search either end of a route" : "Name, city or postcode"}
              value={query}
              onChange={setQuery}
              className="min-w-[min(100%,14rem)] flex-1 lg:w-[17rem]"
            />
            {!showRoutes && (
              <div className="relative max-sm:w-full">
                <select
                  className="control pr-9"
                  value={category}
                  aria-label="Filter by category"
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="All">All categories</option>
                  {Array.from(new Set(locations.map((loc) => loc.category).filter(Boolean)))
                    .sort()
                    .map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
              </div>
            )}
          </div>
        </div>
        {!hasMatches ? (
          <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
            {showRoutes ? <Route className="size-7 text-pine" /> : <MapPin className="size-7 text-pine" />}
            <h2 className="section-title">
              No {hasSaved ? "matching" : "saved"} {showRoutes ? "routes" : "locations"}
            </h2>
            <p className="max-w-sm text-sm text-subtle">
              {hasSaved
                ? "Try a different search."
                : showRoutes
                  ? "Save a distance once to use it in either direction."
                  : "Save your home, office and regular stops to fill in future trips."}
            </p>
            {hasSaved ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => start()}>{showRoutes ? "Add first route" : "Add first location"}</Button>
            )}
          </div>
        ) : showRoutes ? (
          <ul className="divide-y">
            {filteredRoutes.map((route) => (
              <li
                key={route.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 hover:bg-paper/60 sm:px-6 sm:py-4"
              >
                <div className="flex min-w-0 flex-1 basis-full items-center gap-3 text-sm font-semibold [overflow-wrap:anywhere] sm:basis-0">
                  <span>{route.displayFrom}</span>
                  <ArrowLeftRight className="size-4 shrink-0 text-pine" />
                  <span>{route.displayTo}</span>
                </div>
                <span className="text-sm font-bold text-pine tabular-nums">{route.distance} mi</span>
                <div className="flex sm:ml-6">
                  <button
                    className="icon-btn"
                    aria-label={`Edit route from ${route.from} to ${route.to}`}
                    onClick={() => start(route)}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="icon-btn hover:bg-red-50 hover:text-red-700"
                    aria-label={`Delete route from ${route.from} to ${route.to}`}
                    onClick={() => setRemove({ name: `${route.from} ↔ ${route.to}`, id: route.id })}
                  >
                    <Trash2 />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="divide-y">
            {filteredLocations.map((loc) => {
              const Icon = loc.category === "Personal" ? House : loc.category === "Office" ? Building2 : MapPin
              return (
                <li key={loc.id} className="flex items-center gap-3 px-4 py-4 hover:bg-paper/60 sm:gap-4 sm:px-6">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mist text-pine">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <h2 className="font-semibold">{loc.name}</h2>
                    <p className="mt-0.5 text-[13px] text-subtle">
                      {[loc.address, loc.city].filter(Boolean).join(", ")}
                    </p>
                    <p className="mt-1 text-xs font-medium text-subtle sm:hidden">
                      {[loc.postcode || "No postcode", loc.category].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span className="hidden w-32 text-sm text-subtle sm:block">{loc.category}</span>
                  <span className="hidden w-28 text-sm font-semibold uppercase sm:block">
                    {loc.postcode || "No postcode"}
                  </span>
                  <button
                    className="icon-btn hover:bg-red-50 hover:text-red-700"
                    aria-label={`Delete location ${loc.name}`}
                    onClick={() => setRemove({ name: loc.name, id: loc.id })}
                  >
                    <Trash2 />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {open && (
        <Modal
          title={!showRoutes ? "Add location" : editingRouteId ? "Edit saved route" : "Add route"}
          description={
            showRoutes
              ? "One saved distance covers both directions."
              : "Give the location a name you’ll recognise on your trip log."
          }
          busy={busy}
          onClose={() => setOpen(false)}
          protectEdits
          footer={
            <>
              <Button disabled={busy} variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="place-form" disabled={busy || (showRoutes && locations.length < 2)}>
                {busy
                  ? "Saving…"
                  : !showRoutes
                    ? "Add location"
                    : editingRouteId
                      ? "Update distance"
                      : "Save distance"}
              </Button>
            </>
          }
        >
          <form id="place-form" className="space-y-4" onSubmit={submit}>
            {showRoutes ? (
              <>
                {locations.length < 2 && (
                  <p className="text-sm text-amber-800">Save two locations before adding a route.</p>
                )}
                <Select
                  required
                  label="From"
                  options={locationOptions}
                  value={newRoute.from}
                  onChange={(e) => setNewRoute({ ...newRoute, from: e.target.value })}
                />
                <Select
                  required
                  label="To"
                  options={locationOptions}
                  value={newRoute.to}
                  onChange={(e) => setNewRoute({ ...newRoute, to: e.target.value })}
                />
                <Input
                  required
                  min="0"
                  label="Distance (miles)"
                  type="number"
                  placeholder="26"
                  value={newRoute.distance}
                  onChange={(e) => setNewRoute({ ...newRoute, distance: e.target.value })}
                />
              </>
            ) : (
              <>
                <Input
                  label="Location name"
                  required
                  placeholder="Office"
                  value={newLoc.name}
                  onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })}
                />
                <Input
                  label="Street address"
                  value={newLoc.address}
                  onChange={(e) => setNewLoc({ ...newLoc, address: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="City"
                    value={newLoc.city}
                    onChange={(e) => setNewLoc({ ...newLoc, city: e.target.value })}
                  />
                  <Input
                    label="Postcode"
                    value={newLoc.postcode}
                    onChange={(e) => setNewLoc({ ...newLoc, postcode: e.target.value.toUpperCase() })}
                  />
                </div>
                <Select
                  label="Category"
                  placeholder={null}
                  options={categories.map((value) => ({ value, label: value }))}
                  value={newLoc.category}
                  onChange={(e) => setNewLoc({ ...newLoc, category: e.target.value })}
                />
              </>
            )}
            {error && (
              <p className="text-sm text-red-700" role="alert">
                {error}
              </p>
            )}
          </form>
        </Modal>
      )}

      <AlertDialog
        open={!!remove}
        onOpenChange={(open) => {
          if (!open && !busy) setRemove(null)
        }}
      >
        <AlertDialogContent {...deleteFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {showRoutes ? "route" : "location"}?</AlertDialogTitle>
            <AlertDialogDescription>
              {remove?.name} will be removed from your saved {showRoutes ? "routes" : "locations"}. This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className="bg-red-700 hover:bg-red-800"
              onClick={(event) => {
                event.preventDefault()
                void confirmDelete()
              }}
            >
              {busy ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
