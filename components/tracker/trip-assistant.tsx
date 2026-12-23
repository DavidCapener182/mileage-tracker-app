import { useState } from "react"
import { ArrowRight, Loader2, Sparkles } from "lucide-react"
import { getTodayLocalDate } from "@/lib/mileage/date-ranges"
import { formatDate } from "@/lib/mileage/formatters"
import { hasMatchingTrip } from "@/lib/mileage/trip-log"
import type { QuickTripDraft, SavedRoute, TrackerEntry, TrackerLocation } from "@/lib/mileage/types"
import { Button, Input, Modal, Select } from "./controls"

type Props = {
  entries: TrackerEntry[]
  open: boolean
  onClose: () => void
  locations: TrackerLocation[]
  savedRoutes: SavedRoute[]
  onReview: (draft: QuickTripDraft) => Promise<void>
  onAdd: (draft: QuickTripDraft) => Promise<boolean>
  saving: boolean
  onManual: () => void
}

const emptyPrompts = { start: "", finish: "", stops: "", purpose: "" }

export function TripAssistant({
  entries,
  open,
  onClose,
  locations,
  savedRoutes,
  onReview,
  onAdd,
  saving,
  onManual,
}: Props) {
  const [guided, setGuided] = useState(false)
  const [note, setNote] = useState("")
  const [prompts, setPrompts] = useState(emptyPrompts)
  const [parsing, setParsing] = useState(false)
  const [error, setError] = useState("")
  const [draft, setDraft] = useState<QuickTripDraft | null>(null)
  if (!open) return null

  const options = locations.map(({ name, postcode }) => ({
    value: name,
    label: postcode ? `${name} · ${postcode}` : name,
  }))
  const buildGuidedNote = () => {
    const stops = prompts.stops
      .split(",")
      .map((stop) => stop.trim())
      .filter(Boolean)
      .join(", ")
    const visits = stops ? `visited ${stops}` : "made no intermediate stops"
    const purpose = prompts.purpose.trim() ? ` for ${prompts.purpose.trim()}` : ""
    return `Today I left ${prompts.start}, ${visits}, and finished at ${prompts.finish}${purpose}.`
  }

  const parse = async () => {
    const text = guided ? buildGuidedNote() : note.trim()
    if (!text) return setError("Enter a trip note or use the guided prompts.")
    if (!locations.length) return setError("Add a saved location before using the assistant.")
    if (guided) setNote(text)
    setError("")
    setParsing(true)
    try {
      const response = await fetch("/api/ai/quick-trip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, today: getTodayLocalDate(), locations, savedRoutes }),
      })
      const result = await response.json()
      if (!response.ok || result.error) {
        if (result.code === "AI_TEMPORARILY_UNAVAILABLE" || response.status === 503) {
          throw new Error("AI trip parsing is temporarily unavailable. Please try again in a moment.")
        }
        throw new Error(result.error || "Could not parse trip note.")
      }
      setDraft(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not parse trip note.")
    } finally {
      setParsing(false)
    }
  }
  const incomplete =
    draft &&
    (!draft.trip.startPoint ||
      !draft.trip.finishPoint ||
      !draft.trip.date ||
      !draft.distance.totalMiles ||
      draft.distance.missingLegs.length > 0)

  return (
    <Modal
      title="AI trip assistant"
      description={
        draft ? "Check the route and distances before saving." : "Describe your journey to prepare a draft."
      }
      onClose={onClose}
      busy={saving}
      footer={
        draft ? (
          <>
            <Button variant="ghost" className="mr-auto px-2" disabled={saving} onClick={() => setDraft(null)}>
              Dismiss draft
            </Button>
            <Button
              variant={incomplete ? "primary" : "secondary"}
              disabled={saving}
              onClick={() => onReview(draft)}
            >
              Review in form
            </Button>
            {!incomplete && (
              <Button
                disabled={saving}
                onClick={async () => {
                  if (await onAdd(draft)) {
                    setDraft(null)
                    setNote("")
                    setPrompts(emptyPrompts)
                  }
                }}
              >
                Add trip
              </Button>
            )}
          </>
        ) : (
          <>
            <Button className="mr-auto px-1" variant="ghost" onClick={onManual}>
              Enter manually
            </Button>
            <Button disabled={parsing} form="assistant-form" type="submit">
              {parsing ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {parsing ? "Parsing…" : guided ? "Build draft" : "Parse with AI"}
            </Button>
          </>
        )
      }
    >
      {draft ? (
        <div className="space-y-4 text-sm [overflow-wrap:anywhere]" aria-live="polite">
          <div className="space-y-2 rounded-xl bg-mist p-4">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <strong>{formatDate(draft.trip.date)}</strong>
              <span className="text-xs font-medium text-pine-dark">{draft.confidence} confidence</span>
            </div>
            <p className="font-semibold">
              {[
                draft.trip.startPoint,
                draft.trip.stop1,
                draft.trip.stop2,
                draft.trip.stop3,
                draft.trip.stop4,
                draft.trip.finishPoint,
              ]
                .filter(Boolean)
                .join(" → ") || "Route missing"}
            </p>
            {draft.trip.clientsVisited && <p>{draft.trip.clientsVisited}</p>}
            {draft.trip.description && <p className="text-subtle">{draft.trip.description}</p>}
          </div>
          {draft.adhocLocations?.length > 0 && <p>Ad-hoc locations · {draft.adhocLocations.join(", ")}</p>}
          <ul className="divide-y">
            {draft.distance.legs.map((leg, i) => (
              <li key={i} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex flex-wrap items-center gap-1">
                    {leg.from}
                    <ArrowRight className="size-3.5" />
                    {leg.to}
                  </span>
                  <strong className="shrink-0">{leg.distance ? leg.distance + " mi" : "Missing"}</strong>
                </div>
                <p className="mt-1 text-xs text-subtle">
                  {leg.source === "google_maps"
                    ? "Google Maps"
                    : leg.source === "saved_route"
                      ? "Saved route"
                      : leg.error || "Enter manually"}
                </p>
              </li>
            ))}
          </ul>
          <p className="flex justify-between font-bold">
            {draft.distance.missingLegs.length ? "Known distance" : "Total miles"}{" "}
            <span>{draft.distance.totalMiles ? draft.distance.totalMiles + " mi" : "Not calculated"}</span>
          </p>
          {!incomplete && hasMatchingTrip(entries, { ...draft.trip, totalMiles: draft.distance.totalMiles }) && (
            <p role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
              A trip with this date, route and mileage is already logged. Save only if this is a separate journey.
            </p>
          )}
          {incomplete && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
              {draft.metadata.mapsApiConfigured === false && "Google Maps is not configured. "}
              Review the trip in the form to fill in any missing details or miles.
            </p>
          )}
        </div>
      ) : (
        <form
          id="assistant-form"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!parsing) void parse()
          }}
        >
          <div className="segment w-full">
            <button type="button" aria-pressed={!guided} onClick={() => setGuided(false)}>
              Free text
            </button>
            <button type="button" aria-pressed={guided} onClick={() => setGuided(true)}>
              Guided
            </button>
          </div>
          {guided ? (
            <div className="grid gap-3">
              <Select
                required
                label="Start"
                options={options}
                value={prompts.start}
                onChange={(e) => setPrompts({ ...prompts, start: e.target.value })}
              />
              <Input
                label="Stops (comma separated)"
                value={prompts.stops}
                placeholder="Client A, Client B"
                onChange={(e) => setPrompts({ ...prompts, stops: e.target.value })}
              />
              <Select
                required
                label="Finish"
                options={options}
                value={prompts.finish}
                onChange={(e) => setPrompts({ ...prompts, finish: e.target.value })}
              />
              <Input
                label="Purpose"
                value={prompts.purpose}
                placeholder="Site visits"
                onChange={(e) => setPrompts({ ...prompts, purpose: e.target.value })}
              />
            </div>
          ) : (
            <label className="field">
              Trip note
              <textarea
                className="control resize-y p-3"
                rows={5}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Today I left Home, visited Client A and Client B, then returned to the Office."
              />
            </label>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </p>
          )}
        </form>
      )}
    </Modal>
  )
}
