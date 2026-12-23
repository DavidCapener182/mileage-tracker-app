import { useState } from "react"
import { ArrowRight, Copy, CornerDownLeft, Loader2, Plus, X } from "lucide-react"
import {
  addReturnLeg,
  legTotal,
  milesForClaimAmount,
  POINTS,
  POSTCODE_FIELDS,
  resolveLegs,
  STOPS,
  stopCount,
  tripAmounts,
  type Journey,
  type LegDistance,
  type Point,
} from "@/lib/mileage/journey"
import { formatCurrency } from "@/lib/mileage/formatters"
import { parseClaimRate } from "@/lib/mileage/claim-rate"
import { ENTRY_STATUS_OPTIONS, hasMatchingTrip, normalizeLocationName } from "@/lib/mileage/trip-log"
import type { EntryStatus, SavedRoute, TrackerEntry, TrackerLocation } from "@/lib/mileage/types"
import { Button, ClaimRateInput, Input, Modal, Select } from "./controls"

const labels = {
  startPoint: "Start",
  stop1: "1st stop",
  stop2: "2nd stop",
  stop3: "3rd stop",
  stop4: "4th stop",
  finishPoint: "Finish",
}

export function TripEditor({
  initial,
  entries,
  editing,
  distances,
  locations,
  routes,
  onClose,
  onRepeat,
  onSave,
  saving,
}: {
  initial: Journey
  entries: TrackerEntry[]
  editing: boolean
  distances?: LegDistance[]
  locations: TrackerLocation[]
  routes: SavedRoute[]
  onClose: () => void
  onRepeat?: () => void
  onSave: (trip: Journey) => void
  saving: boolean
}) {
  const [journey, setJourney] = useState(initial)
  const [legs, setLegs] = useState(() => resolveLegs(initial, routes, distances))
  const [stopFields, setStopFields] = useState(() => stopCount(initial))
  const [claimDraft, setClaimDraft] = useState<string | null>(null)
  const amounts = tripAmounts(journey)
  const invalidRate = parseClaimRate(journey.claimRate) === null

  const options = locations.map((loc) => ({
    value: loc.name,
    label: loc.postcode ? `${loc.name} · ${loc.postcode}` : loc.name,
  }))
  // Trips can refer to an ad-hoc place or a saved location that has since been removed.
  for (const field of POINTS) {
    const name = initial[field]
    if (name && !options.some((option) => option.value === name)) options.push({ value: name, label: name })
  }

  const update = (patch: Partial<Journey>) => setJourney({ ...journey, ...patch })
  const changeRoute = (next: Journey) => {
    if (editing) {
      setJourney(next)
      return
    }
    const resolved = resolveLegs(next, routes, legs)
    setLegs(resolved)
    setClaimDraft(null)
    setJourney({ ...next, totalMiles: legTotal(resolved) })
  }

  const changePoint = (field: Point, value: string) => {
    const postcode = POSTCODE_FIELDS[field]
    const location = locations.find((loc) => normalizeLocationName(loc.name) === normalizeLocationName(value))
    changeRoute({
      ...journey,
      [field]: value,
      [postcode]: editing && value.trim() ? journey[postcode] : location?.postcode?.trim().toUpperCase() || "",
    })
  }

  const removeStop = (index: number) => {
    const next = { ...journey }
    for (let i = index; i < STOPS.length; i++) {
      const key = STOPS[i]
      const following = STOPS[i + 1]
      next[key] = following ? journey[following] : ""
      next[POSTCODE_FIELDS[key]] = following ? journey[POSTCODE_FIELDS[following]] : ""
    }
    setStopFields(stopFields - 1)
    changeRoute(next)
  }

  const pointRow = (field: Point) => {
    const postcode = POSTCODE_FIELDS[field]
    const isStop = field !== "startPoint" && field !== "finishPoint"
    const label = labels[field]
    return (
      <div key={field} className="flex min-w-0 items-end gap-2 sm:gap-3">
        {editing ? (
          <Input
            className="flex-1"
            label={label}
            required={!isStop}
            value={journey[field]}
            onChange={(e) => changePoint(field, e.target.value)}
          />
        ) : (
          <Select
            className="flex-1"
            label={label}
            value={journey[field]}
            options={options}
            required={!isStop}
            onChange={(e) => changePoint(field, e.target.value)}
            placeholder={isStop ? "None" : "Choose a location"}
          />
        )}
        <Input
          className="w-[34%] sm:w-44"
          aria-label={label + " postcode"}
          label="Postcode"
          autoCapitalize="characters"
          value={journey[postcode]}
          onChange={(e) => update({ [postcode]: e.target.value.toUpperCase() })}
        />
        {isStop && (
          <button
            type="button"
            className="icon-btn w-8 sm:w-11"
            aria-label={`Remove ${label}`}
            onClick={() => removeStop(STOPS.indexOf(field))}
          >
            <X aria-hidden />
          </button>
        )}
      </div>
    )
  }

  return (
    <Modal
      title={editing ? "Edit trip" : "Add trip"}
      onClose={onClose}
      busy={saving}
      protectEdits
      wide
      footer={
        <>
          {!editing && hasMatchingTrip(entries, journey) && (
            <p role="status" className="w-full rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
              A trip with this date, route and mileage is already logged. Save only if this is a separate journey.
            </p>
          )}
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="journey" disabled={saving || invalidRate}>
            {saving && <Loader2 className="animate-spin" />}
            {saving ? "Saving…" : editing ? "Update trip" : "Save trip"}
          </Button>
        </>
      }
    >
      <form
        id="journey"
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (!saving) onSave(journey)
        }}
      >
        <fieldset className="space-y-3" disabled={saving}>
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h3 className="font-bold">Journey</h3>
            {onRepeat && (
              <Button variant="ghost" className="-my-1 px-1 text-pine" onClick={onRepeat}>
                <Copy /> Repeat a trip
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="date"
              label="Date"
              required
              value={journey.date}
              onChange={(e) => update({ date: e.target.value })}
            />
            <Select
              label="Status"
              placeholder={null}
              value={journey.status}
              options={ENTRY_STATUS_OPTIONS}
              onChange={(e) => update({ status: e.target.value as EntryStatus })}
            />
          </div>
          {pointRow("startPoint")}
          {STOPS.slice(0, stopFields).map(pointRow)}
          {pointRow("finishPoint")}
          <div className="flex flex-wrap items-center gap-x-4">
            {stopFields < STOPS.length && (
              <Button className="px-1 text-pine" variant="ghost" onClick={() => setStopFields(stopFields + 1)}>
                <Plus /> Add stop
              </Button>
            )}
            {!editing &&
              journey.startPoint &&
              journey.finishPoint &&
              journey.startPoint !== journey.finishPoint &&
              stopCount(journey) < STOPS.length && (
                <Button
                  className="px-1 text-pine"
                  variant="ghost"
                  onClick={() => {
                    const next = addReturnLeg(journey)
                    changeRoute(next)
                    setStopFields(stopCount(next))
                  }}
                >
                  <CornerDownLeft /> Add return leg
                </Button>
              )}
          </div>
          {editing && (
            <p className="text-xs text-subtle">If the route changes, check the postcodes and total miles below.</p>
          )}
          {!editing && legs.length > 0 && (
            <div className="space-y-2 rounded-xl bg-paper p-3">
              <h3 className="text-[13px] font-semibold">Route distances</h3>
              {legs.map((leg, index) => (
                <label key={index} className="flex items-center gap-2 text-sm text-subtle">
                  <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 [overflow-wrap:anywhere]">
                    {leg.from} <ArrowRight className="size-3.5" aria-hidden /> {leg.to}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    aria-label={`Miles from ${leg.from} to ${leg.to}`}
                    placeholder="Miles"
                    className="control w-24 text-right"
                    value={leg.distance}
                    onChange={(event) => {
                      const next = legs.map((item, i) =>
                        index === i ? { ...item, distance: event.target.value } : item,
                      )
                      setLegs(next)
                      setClaimDraft(null)
                      update({ totalMiles: legTotal(next) })
                    }}
                  />
                  mi
                </label>
              ))}
              {legs.some((leg) => !leg.distance) && (
                <p className="text-sm text-amber-800">
                  Some distances are missing. Fill them in or enter the full mileage below.
                </p>
              )}
            </div>
          )}
        </fieldset>
        <fieldset disabled={saving} className="grid gap-3 border-t pt-5 sm:grid-cols-2">
          <Input
            label="Clients visited"
            value={journey.clientsVisited}
            onChange={(e) => update({ clientsVisited: e.target.value })}
            placeholder="Client or company"
          />
          <Input
            label="Description"
            value={journey.description}
            onChange={(e) => update({ description: e.target.value })}
            placeholder="Purpose of the trip"
          />
        </fieldset>
        <fieldset disabled={saving} className="space-y-4 border-t pt-5">
          <h3 className="font-bold">Mileage &amp; claim</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Input
              className="col-span-2 sm:col-span-1"
              type="number"
              min="0"
              required
              label="Total miles"
              placeholder="0.0"
              value={journey.totalMiles}
              onChange={(e) => {
                setClaimDraft(null)
                update({ totalMiles: e.target.value })
              }}
            />
            <ClaimRateInput
              value={journey.claimRate}
              onChange={(rate) => {
                const adjusted = claimDraft === null ? null : milesForClaimAmount(claimDraft, rate)
                update({ claimRate: rate, totalMiles: adjusted ?? journey.totalMiles })
              }}
            />
            <Input
              type="number"
              min="0"
              required
              label="Charge rate (£/mi)"
              value={journey.chargeRate}
              onChange={(e) => update({ chargeRate: e.target.value })}
            />
          </div>
          <div className="rounded-xl bg-mist p-4">
            <div className="grid grid-cols-2 items-center gap-4">
              <Input
                type="number"
                label="Claim amount (£)"
                min="0"
                step="0.01"
                disabled={invalidRate}
                value={invalidRate ? "" : (claimDraft ?? amounts.totalClaim ?? "")}
                onChange={(e) => {
                  setClaimDraft(e.target.value)
                  const adjusted = milesForClaimAmount(e.target.value, journey.claimRate)
                  if (adjusted !== null) update({ totalMiles: adjusted })
                }}
                onBlur={() => setClaimDraft(null)}
              />
              <p className="field">
                Chargeable
                <span className="flex min-h-11 items-center text-xl font-bold text-pine">
                  {formatCurrency(amounts.totalCharge)}
                </span>
              </p>
            </div>
            <p className="mt-2 text-xs text-subtle">Changing the claim amount recalculates total miles.</p>
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
