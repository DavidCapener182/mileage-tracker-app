"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { CarFront, Download, Milestone, Plus, ReceiptText, Sparkles, Wallet } from "lucide-react"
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
import { calculateKpis } from "@/lib/mileage/calculations"
import { CLAIM_RATE_HELP, parseClaimRate } from "@/lib/mileage/claim-rate"
import { getClaimMonthKeyForDate, getTodayLocalDate, isDateInClaimMonth } from "@/lib/mileage/date-ranges"
import { formatCurrency, formatDate, formatMileage } from "@/lib/mileage/formatters"
import { createJourney, POINTS, tripAmounts, type Journey } from "@/lib/mileage/journey"
import {
  DEFAULT_FILTERS,
  getRecentTemplates,
  getTripLog,
  hasMissingPostcode,
  normalizeLocationName,
  type TripFilters,
} from "@/lib/mileage/trip-log"
import type {
  EntryStatus,
  QuickTripDraft,
  SavedRoute,
  TrackerEntry as Entry,
  TrackerLocation as Location,
} from "@/lib/mileage/types"
import { Button, useDialogFocus } from "./controls"
import { EmptyState } from "./empty-state"
import { EntryList } from "./entry-list"
import { KpiSummary } from "./kpi-summary"
import { TripAssistant } from "./trip-assistant"
import { ExportPreview, RateSettings, readRates, Templates, TripDetails, type Rates } from "./trip-dialogs"
import { TripEditor } from "./trip-editor"
import { TripToolbar } from "./trip-toolbar"

type Editor = { initial: Journey; entryId?: string; draft?: QuickTripDraft }

const normalizePostcode = (value: string | undefined) => (value || "").trim().toUpperCase()
const UK_POSTCODE_REGEX = /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i
const extractUKPostcode = (value: string | undefined) => normalizePostcode(value?.match(UK_POSTCODE_REGEX)?.[0])

const getResolvedLocationAddressParts = (name: string, resolvedAddress: string | undefined, postcode: string) => {
  const cleanedAddress = (resolvedAddress || "").replace(/,\s*UK$/i, "").trim()
  const addressWithoutPostcode = cleanedAddress
    .replace(UK_POSTCODE_REGEX, "")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/,\s*$/, "")
    .trim()

  const parts = addressWithoutPostcode
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)

  if (parts.length >= 2) {
    return {
      address: parts.slice(0, -1).join(", "),
      city: parts[parts.length - 1],
    }
  }

  return {
    address: parts[0] || name,
    city: postcode ? "" : parts[1] || "",
  }
}

export function TrackerView({
  userId,
  month,
  onMonthChange,
  locations,
  savedRoutes,
  entries,
  onAddLocation,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onDeleteAll,
  onRefresh,
  onOpenLocationsTab,
}: {
  userId: string
  month: string
  onMonthChange: (month: string) => void
  locations: Location[]
  savedRoutes: SavedRoute[]
  entries: Entry[]
  onAddLocation: (loc: Omit<Location, "id">) => Promise<void>
  onAddEntry: (entry: Omit<Entry, "id" | "createdat">) => Promise<void>
  onUpdateEntry: (id: string, data: Partial<Entry>) => Promise<void>
  onDeleteEntry: (id: string) => Promise<void>
  onDeleteAll: () => Promise<void>
  onRefresh: () => Promise<void>
  onOpenLocationsTab: () => void
}) {
  const [filters, setFilters] = useState<TripFilters>(DEFAULT_FILTERS)
  const [panel, setPanel] = useState<"assistant" | "rates" | "export" | "templates" | null>(null)
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [deletion, setDeletion] = useState<Entry | "all" | null>(null)
  const deleteFocus = useDialogFocus()
  const [deleting, setDeleting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [rates, setRates] = useState(() => readRates(userId))
  const [assistantKey, setAssistantKey] = useState(0)
  const [addedIds, setAddedIds] = useState<Record<string, true>>({})
  const previousIds = useRef(new Set(entries.map((entry) => entry.id)))
  const savedParsedLocationNamesRef = useRef<Set<string>>(new Set())

  const monthEntries = useMemo(
    () => entries.filter((entry) => isDateInClaimMonth(entry.date, month)),
    [entries, month],
  )
  const { visible, visits, exportEntries } = useMemo(
    () => getTripLog(monthEntries, filters),
    [monthEntries, filters],
  )
  const totals = calculateKpis(visible)
  const details = entries.find((entry) => entry.id === detailsId)
  const recent = getRecentTemplates(visible.length ? visible : entries)
  const filtered = Boolean(
    filters.search.trim() || filters.visit !== "all" || filters.status !== "all" || filters.missingPostcode,
  )
  const closePanel = () => setPanel(null)
  const locationByName = useMemo(
    () => new Map(locations.map((location) => [normalizeLocationName(location.name), location])),
    [locations],
  )
  const getPostcodeForLocation = (name: string) =>
    normalizePostcode(locationByName.get(normalizeLocationName(name))?.postcode)

  useEffect(() => {
    const added = entries.filter((entry) => !previousIds.current.has(entry.id))
    previousIds.current = new Set(entries.map((entry) => entry.id))
    if (!added.length) return
    setAddedIds(Object.fromEntries(added.map(({ id }) => [id, true])))
  }, [entries])

  useEffect(() => {
    if (!Object.keys(addedIds).length) return
    const timer = setTimeout(() => setAddedIds({}), 2200)
    return () => clearTimeout(timer)
  }, [addedIds])

  const saveRates = (next: Rates) => {
    try {
      localStorage.setItem(`mileage-settings:${userId}`, JSON.stringify(next))
      setRates(next)
      closePanel()
      toast({ title: "Default rates saved", description: "These rates apply to new trips on this device." })
    } catch {
      toast({
        title: "Could not save rates",
        description: "Check your browser’s storage settings.",
        variant: "destructive",
      })
    }
  }

  const refresh = async () => {
    setRefreshing(true)
    try {
      await onRefresh()
      toast({ title: "Trips refreshed" })
    } catch {
      toast({
        title: "Could not refresh trips",
        description: "Check your connection and try again.",
        variant: "destructive",
      })
    } finally {
      setRefreshing(false)
    }
  }

  const changeStatus = async (id: string, status: EntryStatus) => {
    if (updatingStatus || status === entries.find((entry) => entry.id === id)?.status) return
    setUpdatingStatus(id)
    try {
      await onUpdateEntry(id, { status })
      toast({ title: "Claim status updated" })
    } catch {
      toast({ title: "Could not update status", description: "Please try again.", variant: "destructive" })
    } finally {
      setUpdatingStatus(null)
    }
  }

  const deleteTrips = async () => {
    if (!deletion || deleting) return
    setDeleting(true)
    try {
      if (deletion === "all") await onDeleteAll()
      else await onDeleteEntry(deletion.id)
      toast({ title: deletion === "all" ? "All trips deleted" : "Trip deleted" })
      setDeletion(null)
    } catch (error) {
      toast({
        title: "Could not delete",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      })
    } finally {
      setDeleting(false)
    }
  }

  const defaults = {
    date: getTodayLocalDate(),
    claimRate: rates.defaultClaimRate,
    chargeRate: rates.defaultChargeRate,
    status: "draft" as const,
  }
  const addTrip = () => {
    if (locations.length < 2) {
      toast({
        title: "Add locations first",
        description: "Save at least two locations before adding a trip.",
        variant: "destructive",
      })
      closePanel()
      onOpenLocationsTab()
      return
    }
    closePanel()
    setEditor({ initial: createJourney({}, defaults) })
  }

  const editTrip = (entry: Entry) => {
    setDetailsId(null)
    setEditor({
      entryId: entry.id,
      initial: createJourney(entry, {
        date: entry.date,
        claimRate: entry.claimRate || defaults.claimRate,
        chargeRate: entry.chargeRate || defaults.chargeRate,
        status: entry.status || "draft",
      }),
    })
  }

  const duplicate = (entry: Entry) => {
    closePanel()
    setDetailsId(null)
    setEditor({ initial: createJourney(entry, defaults, getPostcodeForLocation) })
  }

  const getQuickDraftRoutePoints = (trip: QuickTripDraft["trip"]) =>
    [
      { name: trip.startPoint, postcode: trip.startPostcode },
      { name: trip.stop1, postcode: trip.stop1Postcode },
      { name: trip.stop2, postcode: trip.stop2Postcode },
      { name: trip.stop3, postcode: trip.stop3Postcode },
      { name: trip.stop4, postcode: trip.stop4Postcode },
      { name: trip.finishPoint, postcode: trip.finishPostcode },
    ]
      .map((point) => ({
        name: (point.name || "").trim(),
        postcode: normalizePostcode(point.postcode),
      }))
      .filter((point) => point.name)

  const getResolvedAddressForDraftLocation = (draft: QuickTripDraft, name: string) => {
    const resolvedAddresses = draft.metadata.resolvedAddresses || {}
    const exact = resolvedAddresses[name]
    if (exact) return exact

    const normalizedName = normalizeLocationName(name)
    const matchedKey = Object.keys(resolvedAddresses).find((key) => normalizeLocationName(key) === normalizedName)
    return matchedKey ? resolvedAddresses[matchedKey] : undefined
  }

  const saveParsedAdhocLocations = async (draft: QuickTripDraft, activePointNames?: string[]) => {
    const activeNames = activePointNames
      ? new Set(activePointNames.map((name) => normalizeLocationName(name)).filter(Boolean))
      : null
    const routePoints = getQuickDraftRoutePoints(draft.trip)
    const existingNames = new Set([
      ...locations.map((location) => normalizeLocationName(location.name)).filter(Boolean),
      ...Array.from(savedParsedLocationNamesRef.current),
    ])
    const rowsToSave: Array<Omit<Location, "id"> & { normalizedName: string }> = []

    for (const rawName of draft.adhocLocations || []) {
      const name = rawName.trim()
      const normalizedName = normalizeLocationName(name)
      if (!name || !normalizedName || existingNames.has(normalizedName)) continue
      if (activeNames && !activeNames.has(normalizedName)) continue

      const routePoint = routePoints.find((point) => normalizeLocationName(point.name) === normalizedName)
      const resolvedAddress = getResolvedAddressForDraftLocation(draft, name)
      const postcode = routePoint?.postcode || extractUKPostcode(resolvedAddress)
      if (!postcode) continue

      const { address, city } = getResolvedLocationAddressParts(name, resolvedAddress, postcode)
      rowsToSave.push({
        name,
        address,
        city,
        postcode,
        category: "Venue",
        normalizedName,
      })
      existingNames.add(normalizedName)
    }

    for (const { normalizedName, ...row } of rowsToSave) {
      await onAddLocation(row)
      savedParsedLocationNamesRef.current.add(normalizedName)
    }

    return rowsToSave.length
  }

  const fromDraft = (draft: QuickTripDraft) =>
    createJourney(
      {
        ...draft.trip,
        totalMiles: draft.distance.missingLegs.length ? "" : draft.distance.totalMiles,
      },
      { ...defaults, date: draft.trip.date || defaults.date },
      getPostcodeForLocation,
    )

  const reviewDraft = async (draft: QuickTripDraft) => {
    setSaving(true)
    try {
      const count = await saveParsedAdhocLocations(draft)
      if (count) toast({ title: "Parsed locations saved", description: `${count} added to saved locations.` })
    } catch {
      toast({
        title: "Could not save parsed locations",
        description: "You can still review the draft.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
    closePanel()
    setEditor({ initial: fromDraft(draft), draft })
  }

  const saveTrip = async (journey: Journey, entryId?: string, draft?: QuickTripDraft) => {
    if (saving) return false
    if (!journey.startPoint.trim() || !journey.finishPoint.trim() || !journey.date || !journey.totalMiles) {
      toast({
        title: "Missing details",
        description: "Enter a date, start, finish and total miles.",
        variant: "destructive",
      })
      return false
    }
    const claimRate = parseClaimRate(journey.claimRate)
    const { totalClaim, totalCharge } = tripAmounts(journey)
    if (claimRate === null || totalClaim === null) {
      toast({ title: "Check mileage and claim rate", description: CLAIM_RATE_HELP, variant: "destructive" })
      return false
    }
    setSaving(true)
    try {
      const saved = draft
        ? await saveParsedAdhocLocations(
            draft,
            POINTS.map((key) => journey[key]),
          )
        : 0
      const data = { ...journey, claimRate: String(claimRate), totalClaim, totalCharge }
      if (entryId) await onUpdateEntry(entryId, data)
      else await onAddEntry(data)
      if (!isDateInClaimMonth(journey.date, month)) onMonthChange(getClaimMonthKeyForDate(journey.date))
      if (draft) setAssistantKey((key) => key + 1)
      setEditor(null)
      closePanel()
      toast({
        title: entryId ? "Trip updated" : "Trip saved",
        description: saved
          ? `${saved} parsed location${saved === 1 ? "" : "s"} also saved.`
          : `${formatDate(journey.date)} · ${formatMileage(journey.totalMiles)} miles · ${formatCurrency(data.totalClaim)} claim`,
      })
      return true
    } catch (error) {
      toast({
        title: "Could not save trip",
        description: error instanceof Error ? error.message : "Please check your connection and try again.",
        variant: "destructive",
      })
      return false
    } finally {
      setSaving(false)
    }
  }

  const assistantButton = (
    <Button
      variant="secondary"
      className="flex-1 whitespace-nowrap max-[365px]:px-2 max-[365px]:text-[13px] sm:flex-none"
      onClick={() => setPanel("assistant")}
    >
      <Sparkles className="text-pine" /> AI assistant
    </Button>
  )
  const addButton = (
    <Button
      className="flex-1 whitespace-nowrap max-[365px]:px-2 max-[365px]:text-[13px] sm:flex-none"
      onClick={addTrip}
    >
      <Plus /> Add trip
    </Button>
  )

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="page-title">My trips</h1>
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            className="px-3 sm:px-4"
            onClick={() => setPanel("export")}
            disabled={!exportEntries.length}
          >
            <Download /> Export Excel
          </Button>
          <div className="hidden items-center gap-2.5 sm:flex">
            {assistantButton}
            {addButton}
          </div>
        </div>
      </div>
      <KpiSummary
        month={month}
        onChange={onMonthChange}
        metrics={[
          { label: "Total miles", value: formatMileage(totals.miles), icon: Milestone },
          {
            label: "Reimbursement",
            value: formatCurrency(totals.reimbursement),
            icon: Wallet,
            hint: `Default ${formatCurrency(rates.defaultClaimRate)}/mi`,
          },
          {
            label: "Charge-out",
            value: formatCurrency(totals.chargeOut),
            icon: ReceiptText,
            hint: `Default ${formatCurrency(rates.defaultChargeRate)}/mi`,
          },
          { label: "Trips", value: String(totals.trips), icon: CarFront },
        ]}
      />
      <section className="panel overflow-hidden" aria-label="Trip log">
        <TripToolbar
          visits={visits}
          filters={filters}
          onChange={setFilters}
          total={visible.length}
          hasHistory={entries.length > 0}
          missing={visible.filter(hasMissingPostcode).length}
          refreshing={refreshing}
          onRefresh={refresh}
          onRepeat={() => setPanel("templates")}
          onRates={() => setPanel("rates")}
          onDeleteAll={() => setDeletion("all")}
        />
        {visible.length ? (
          <EntryList
            entries={visible}
            addedIds={addedIds}
            updatingStatus={updatingStatus}
            onStatus={changeStatus}
            onShow={(entry) => setDetailsId(entry.id)}
            onEdit={editTrip}
            onDuplicate={duplicate}
            onDelete={setDeletion}
          />
        ) : (
          <EmptyState
            hasTrips={monthEntries.length > 0}
            hasLocations={locations.length >= 2}
            onClear={() => setFilters(DEFAULT_FILTERS)}
            onAdd={addTrip}
            onLocations={onOpenLocationsTab}
          />
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-subtle sm:px-5 sm:text-[13px]">
          <p aria-live="polite">
            {filtered
              ? `Showing ${visible.length} of ${monthEntries.length} trips · Totals reflect filters`
              : `${monthEntries.length} ${monthEntries.length === 1 ? "trip" : "trips"} this period`}
          </p>
          <button className="min-h-8 font-semibold text-pine hover:underline" onClick={() => setPanel("rates")}>
            Default rates · £{rates.defaultClaimRate} / £{rates.defaultChargeRate}
          </button>
        </div>
      </section>
      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t bg-white px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] shadow-[0_-4px_16px_#133b3010] sm:hidden">
        {assistantButton}
        {addButton}
      </div>

      <TripAssistant
        key={assistantKey}
        entries={entries}
        open={panel === "assistant"}
        onClose={closePanel}
        locations={locations}
        savedRoutes={savedRoutes}
        onReview={reviewDraft}
        onAdd={(draft) => saveTrip(fromDraft(draft), undefined, draft)}
        saving={saving}
        onManual={addTrip}
      />

      {editor && (
        <TripEditor
          key={editor.entryId || editor.initial.startPoint || "new"}
          initial={editor.initial}
          entries={entries}
          editing={!!editor.entryId}
          distances={editor.draft?.distance.legs}
          locations={locations}
          routes={savedRoutes}
          onClose={() => setEditor(null)}
          onRepeat={
            entries.length && !editor.entryId && !editor.initial.startPoint
              ? () => setPanel("templates")
              : undefined
          }
          onSave={(journey) => saveTrip(journey, editor.entryId, editor.draft)}
          saving={saving}
        />
      )}

      {panel === "templates" && entries[0] && (
        <Templates recent={recent} last={entries[0]} onClose={closePanel} onChoose={duplicate} />
      )}
      {panel === "rates" && <RateSettings rates={rates} onSave={saveRates} onClose={closePanel} />}
      {panel === "export" && (
        <ExportPreview
          entries={exportEntries}
          month={month}
          status={filters.status}
          onClose={closePanel}
          onReview={() => {
            setFilters({ ...DEFAULT_FILTERS, status: filters.status, missingPostcode: true })
            closePanel()
          }}
        />
      )}

      {details && (
        <TripDetails
          entry={details}
          routes={savedRoutes}
          onClose={() => setDetailsId(null)}
          onEdit={() => editTrip(details)}
          onDuplicate={() => duplicate(details)}
          onDelete={() => {
            setDetailsId(null)
            setDeletion(details)
          }}
          onStatus={(status) => changeStatus(details.id, status)}
          updating={!!updatingStatus}
        />
      )}

      <AlertDialog
        open={!!deletion}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletion(null)
        }}
      >
        <AlertDialogContent {...deleteFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>{deletion === "all" ? "Delete all trips?" : "Delete this trip?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {deletion === "all"
                ? `This permanently deletes all ${entries.length} trips across every claim period, including trips hidden by filters.`
                : deletion &&
                  `${formatDate(deletion.date)} · ${deletion.startPoint} → ${deletion.finishPoint} will be permanently removed.`}{" "}
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="bg-red-700 hover:bg-red-800"
              onClick={(event) => {
                event.preventDefault()
                void deleteTrips()
              }}
            >
              {deleting ? "Deleting…" : deletion === "all" ? "Delete all trips" : "Delete trip"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
