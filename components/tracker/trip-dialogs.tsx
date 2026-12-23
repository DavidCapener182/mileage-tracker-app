import { useState } from "react"
import { AlertCircle, Check, Copy, Download, FileSpreadsheet, Pencil, Trash2 } from "lucide-react"
import { calculateKpis, CHARGE_OUT_RATE } from "@/lib/mileage/calculations"
import { DEFAULT_CLAIM_RATE, parseClaimRate } from "@/lib/mileage/claim-rate"
import { getClaimMonthRangeLabel, getMonthLabel } from "@/lib/mileage/date-ranges"
import { downloadMileageExcelWorkbook } from "@/lib/mileage/excel-export"
import { formatCurrency, formatDate, formatMileage, formatMiles } from "@/lib/mileage/formatters"
import { savedDistance } from "@/lib/mileage/journey"
import {
  ENTRY_STATUS_OPTIONS,
  VISIT_FILTER_OPTIONS,
  entryMatchesVisitFilter,
  getEntryRoutePostcodes,
  hasMissingPostcode,
} from "@/lib/mileage/trip-log"
import type { EntryStatus, SavedRoute, TrackerEntry } from "@/lib/mileage/types"
import { toast } from "@/hooks/use-toast"
import { Button, ClaimRateInput, Input, Modal } from "./controls"
import { RouteText } from "./entry-list"

export function ExportPreview({
  entries,
  month,
  status,
  onClose,
  onReview,
}: {
  entries: TrackerEntry[]
  month: string
  status: EntryStatus | "all"
  onClose: () => void
  onReview: () => void
}) {
  const sheets = VISIT_FILTER_OPTIONS.map(({ value, label }) => ({
    name: label,
    entries: entries.filter((entry) => entryMatchesVisitFilter(entry, value)),
  }))
  const download = () => {
    const label = status === "all" ? month : `${month}-${status}`
    downloadMileageExcelWorkbook({
      title: `${getMonthLabel(month)} Mileage Claim`,
      claimPeriodLabel: getClaimMonthRangeLabel(month, " - "),
      fileName: `mileage_tracker_export_${label}.xlsx`,
      sheets,
    })
    onClose()
    toast({ title: "Export ready", description: "Your Excel download has started." })
  }
  const totals = calculateKpis(entries)
  const missing = entries.filter(hasMissingPostcode).length
  return (
    <Modal
      title="Excel preview"
      description={getClaimMonthRangeLabel(month)}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!entries.length} onClick={download}>
            <Download /> Export Excel
          </Button>
        </>
      }
    >
      <div className="space-y-5 text-sm">
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-mist p-4">
          {[
            ["Trips", entries.length],
            ["Miles", formatMileage(totals.miles)],
            ["Claim", formatCurrency(totals.reimbursement)],
            ["Charge", formatCurrency(totals.chargeOut)],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-subtle">{label}</p>
              <p className="text-xl font-bold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        <div>
          <h3 className="mb-2 font-semibold">Workbook tabs</h3>
          {sheets.map(({ name, entries: rows }) => (
            <p key={name} className="flex items-center gap-2 border-t py-2">
              <FileSpreadsheet className="size-4 text-pine" />
              {name}
              <span className="ml-auto tabular-nums">
                {rows.length} {rows.length === 1 ? "trip" : "trips"}
              </span>
            </p>
          ))}
        </div>
        <p className="text-subtle">
          Includes {status === "all" ? "all trips" : `only ${status} trips`} in this claim period. Searches, visit
          tabs and postcode filters only affect the list.
        </p>
        {missing > 0 && (
          <button
            onClick={onReview}
            className="flex w-full items-center gap-2 rounded-xl bg-amber-50 p-3 text-left text-amber-900 hover:bg-amber-100"
          >
            <AlertCircle className="size-5 shrink-0" />
            <span>
              {missing} {missing === 1 ? "trip has" : "trips have"} missing postcodes
            </span>
            <span className="ml-auto font-semibold underline">Review</span>
          </button>
        )}
      </div>
    </Modal>
  )
}

export type Rates = { defaultClaimRate: string; defaultChargeRate: string }

export function readRates(userId: string): Rates {
  let saved: Partial<Rates> | null = null
  try {
    saved = JSON.parse(localStorage.getItem(`mileage-settings:${userId}`) || "null")
  } catch {
    // Storage can be unavailable in a private browser.
  }
  return {
    defaultClaimRate:
      typeof saved?.defaultClaimRate === "string" && parseClaimRate(saved.defaultClaimRate) !== null
        ? saved.defaultClaimRate
        : DEFAULT_CLAIM_RATE,
    defaultChargeRate: saved?.defaultChargeRate || String(CHARGE_OUT_RATE),
  }
}

export function RateSettings({
  rates,
  onSave,
  onClose,
}: {
  rates: Rates
  onSave: (value: Rates) => void
  onClose: () => void
}) {
  const [claim, setClaim] = useState(rates.defaultClaimRate)
  const [charge, setCharge] = useState(rates.defaultChargeRate)
  const parsedClaim = parseClaimRate(claim)
  return (
    <Modal
      title="Default rates"
      description="New trips and AI drafts use these rates on this device. Existing trips keep their saved rates."
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button form="rates" type="submit" disabled={parsedClaim === null}>
            Save rates
          </Button>
        </>
      }
    >
      <form
        id="rates"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (parsedClaim !== null) onSave({ defaultClaimRate: String(parsedClaim), defaultChargeRate: charge })
        }}
      >
        <ClaimRateInput value={claim} onChange={setClaim} />
        <Input
          type="number"
          min="0"
          required
          label="Charge rate (£/mi)"
          value={charge}
          onChange={(event) => setCharge(event.target.value)}
        />
      </form>
    </Modal>
  )
}

export function Templates({
  recent,
  last,
  onClose,
  onChoose,
}: {
  recent: TrackerEntry[]
  last: TrackerEntry
  onClose: () => void
  onChoose: (entry: TrackerEntry) => void
}) {
  return (
    <Modal
      title="Repeat a trip"
      description="Start a draft for today with the same route, client and purpose."
      onClose={onClose}
    >
      <Button className="mb-4 w-full" onClick={() => onChoose(last)}>
        <Copy /> Duplicate last trip
      </Button>
      <div className="divide-y">
        {recent.map((entry) => (
          <button
            key={entry.id}
            className="block w-full rounded-lg px-2 py-3 text-left text-sm hover:bg-paper"
            onClick={() => onChoose(entry)}
          >
            <RouteText entry={entry} />
            <span className="mt-1 block text-xs text-subtle">
              {formatDate(entry.date)} · {formatMiles(entry.totalMiles)} · {formatCurrency(entry.totalClaim)}
            </span>
          </button>
        ))}
      </div>
    </Modal>
  )
}

export function TripDetails({
  entry,
  routes,
  onClose,
  onEdit,
  onDelete,
  onDuplicate,
  onStatus,
  updating,
}: {
  entry: TrackerEntry
  routes: SavedRoute[]
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  onDuplicate: () => void
  onStatus: (status: EntryStatus) => void
  updating: boolean
}) {
  const points = getEntryRoutePostcodes(entry)
  const saved =
    points.length > 1 &&
    points.slice(1).every(({ point }, index) => savedDistance(routes, points[index].point, point))
  return (
    <Modal
      title={formatDate(entry.date)}
      description={saved ? "Saved route" : "Manual miles"}
      onClose={onClose}
      footer={
        <>
          <button
            className="icon-btn mr-auto text-red-700 hover:bg-red-50 hover:text-red-800"
            aria-label="Delete trip"
            onClick={onDelete}
          >
            <Trash2 />
          </button>
          <Button variant="secondary" className="max-[380px]:px-2 max-[380px]:text-[13px]" onClick={onDuplicate}>
            <Copy /> Duplicate
          </Button>
          <Button className="max-[380px]:px-2 max-[380px]:text-[13px]" onClick={onEdit}>
            <Pencil /> Edit trip
          </Button>
        </>
      }
    >
      <div className="space-y-5 text-sm [overflow-wrap:anywhere]">
        <dl className="grid grid-cols-3 gap-2 rounded-xl bg-mist p-3 tabular-nums">
          {[
            ["Miles", formatMileage(entry.totalMiles)],
            ["Claim", formatCurrency(entry.totalClaim)],
            ["Charge", formatCurrency(entry.totalCharge)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-subtle">{label}</dt>
              <dd className="mt-1 font-bold sm:text-lg">{value}</dd>
            </div>
          ))}
        </dl>
        <ol className="space-y-3">
          {points.map(({ point, postcode }, index) => (
            <li key={index} className="flex items-baseline gap-2">
              <span className="w-11 shrink-0 text-xs text-subtle">
                {index === 0 ? "Start" : index === points.length - 1 ? "Finish" : `Stop ${index}`}
              </span>
              <span className="font-semibold">{point}</span>
              <span className={`ml-auto shrink-0 text-xs ${postcode ? "text-subtle" : "text-amber-800"}`}>
                {postcode || "Postcode missing"}
              </span>
            </li>
          ))}
        </ol>
        <div className="space-y-2 border-t pt-4">
          {[
            ["Client", entry.clientsVisited],
            ["Description", entry.description],
            ["Comments", entry.comments],
            ["Claim rate", `£${entry.claimRate}/mi`],
            ["Charge rate", `£${entry.chargeRate}/mi`],
          ].map(
            ([label, value]) =>
              value && (
                <div className="flex gap-3" key={label}>
                  <span className="w-24 shrink-0 text-subtle">{label}</span>
                  <span>{value}</span>
                </div>
              ),
          )}
        </div>
        <div>
          <h3 className="mb-2 font-semibold">Claim status</h3>
          <div className="segment w-full" role="group" aria-label="Claim status">
            {ENTRY_STATUS_OPTIONS.map(({ value, label }) => (
              <button
                disabled={updating}
                aria-pressed={(entry.status || "draft") === value}
                className="px-1! max-sm:text-xs!"
                key={value}
                onClick={() => onStatus(value)}
              >
                {entry.status === value && <Check className="hidden size-4 sm:block" />}
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
