import * as Menu from "@radix-ui/react-dropdown-menu"
import { ArrowRight, Circle, Copy, Ellipsis, FileText, MapPin, MapPinOff, Pencil, Trash2 } from "lucide-react"
import type { EntryStatus, TrackerEntry } from "@/lib/mileage/types"
import { formatCurrency, formatDate, formatMileage } from "@/lib/mileage/formatters"
import { getEntryRoutePostcodes, hasMissingPostcode } from "@/lib/mileage/trip-log"
import { StatusBadge } from "./status-badge"
import { useMenuAction } from "./controls"

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" })
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })

export function RouteText({ entry }: { entry: TrackerEntry }) {
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 text-left font-semibold text-ink [overflow-wrap:anywhere]">
      {getEntryRoutePostcodes(entry).map(({ point }, index) => (
        <span key={index} className="inline-flex min-w-0 items-center gap-1.5">
          {index > 0 && <ArrowRight aria-hidden className="size-3.5 shrink-0 text-subtle" />}
          {point}
        </span>
      ))}
    </span>
  )
}

function RouteSummary({ entry }: { entry: TrackerEntry }) {
  const stops = getEntryRoutePostcodes(entry).slice(1, -1)
  const missing = hasMissingPostcode(entry)
  return (
    <span className="relative flex flex-col gap-1.5 pl-6 text-left leading-5">
      <span
        className={`absolute top-[10px] left-[7px] border-l border-dashed border-[#91b6a7] ${missing ? "bottom-8" : "bottom-[10px]"}`}
      />
      <span className="flex min-w-0 items-center gap-2">
        <Circle className="absolute left-0.5 size-[11px] fill-white text-pine" strokeWidth={3} aria-hidden />
        <span className="truncate font-semibold">{entry.startPoint}</span>
        {entry.startPostcode && (
          <span className="hidden shrink-0 text-xs text-subtle xl:block">{entry.startPostcode}</span>
        )}
      </span>
      {stops.length > 0 && (
        <span className="truncate text-[13px] text-subtle">via {stops.map((stop) => stop.point).join(", ")}</span>
      )}
      <span className="flex min-w-0 items-center gap-2">
        <MapPin className="absolute -left-px size-[17px] fill-white text-pine" strokeWidth={2.3} aria-hidden />
        <span className="truncate font-semibold">{entry.finishPoint}</span>
        {entry.finishPostcode && (
          <span className="hidden shrink-0 text-xs text-subtle xl:block">{entry.finishPostcode}</span>
        )}
      </span>
      {missing && (
        <span className="flex items-center gap-1 text-xs font-medium text-amber-800">
          <MapPinOff aria-hidden className="size-3.5" /> Missing postcode
        </span>
      )}
    </span>
  )
}

interface EntryActions {
  onShow: (entry: TrackerEntry) => void
  onEdit: (entry: TrackerEntry) => void
  onDuplicate: (entry: TrackerEntry) => void
  onDelete: (entry: TrackerEntry) => void
}

function TripMenu({ entry, onShow, onEdit, onDuplicate, onDelete }: { entry: TrackerEntry } & EntryActions) {
  const { afterClose, onCloseAutoFocus } = useMenuAction()
  return (
    <Menu.Root>
      <Menu.Trigger
        className="icon-btn"
        aria-label={`Trip options for ${formatDate(entry.date)}, ${entry.startPoint} to ${entry.finishPoint}`}
      >
        <Ellipsis aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={4}
          collisionPadding={8}
          className="menu-surface min-w-44"
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <Menu.Item className="menu-item" onSelect={afterClose(() => onShow(entry))}>
            <FileText /> View details
          </Menu.Item>
          <Menu.Item className="menu-item" onSelect={afterClose(() => onEdit(entry))}>
            <Pencil /> Edit trip
          </Menu.Item>
          <Menu.Item className="menu-item" onSelect={afterClose(() => onDuplicate(entry))}>
            <Copy /> Duplicate trip
          </Menu.Item>
          <Menu.Separator className="my-1 h-px bg-line" />
          <Menu.Item className="menu-item text-red-700" onSelect={afterClose(() => onDelete(entry))}>
            <Trash2 /> Delete trip
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

export function EntryList({
  entries,
  addedIds,
  onStatus,
  updatingStatus,
  ...actions
}: EntryActions & {
  entries: TrackerEntry[]
  addedIds: Record<string, true>
  onStatus: (id: string, status: EntryStatus) => void
  updatingStatus: string | null
}) {
  return (
    <table className="block w-full table-fixed text-left text-sm lg:table" aria-label="Trips">
      <thead className="border-y bg-[#f7f9f8] text-xs font-semibold text-subtle max-lg:sr-only">
        <tr className="[&>th]:px-3 [&>th]:py-3 [&>th]:font-semibold">
          <th scope="col" className="w-[11%] pl-5!">
            Date
          </th>
          <th scope="col" className="w-[22%] xl:w-[27%]">
            Route
          </th>
          <th scope="col">Client &amp; purpose</th>
          <th scope="col" className="w-[9%] text-right">
            Miles
          </th>
          <th scope="col" className="w-[10%] text-right">
            Claim
          </th>
          <th scope="col" className="w-[10%] text-right">
            Charge
          </th>
          <th scope="col" className="w-[144px] pl-6!">
            Status
          </th>
          <th scope="col" className="w-[60px]">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="block divide-y border-t lg:table-row-group lg:border-t-0">
        {entries.map((entry) => {
          const date = new Date(`${entry.date}T00:00:00`)
          const validDate = Number.isFinite(date.getTime())
          return (
            <tr
              key={entry.id}
              className={`group relative grid grid-cols-[1fr_1fr_1fr_2.5rem] items-center gap-y-2 px-4 pt-1.5 pb-4 transition-colors hover:bg-[#f9fbfa] lg:table-row lg:[&>td]:px-3 lg:[&>td]:py-4 ${addedIds[entry.id] ? "animate-in bg-mist fade-in" : ""}`}
            >
              <td className="col-span-2 row-start-1 text-xs text-subtle lg:pl-5! lg:text-sm">
                <time dateTime={entry.date} className="font-semibold text-ink">
                  <span className="lg:hidden">{formatDate(entry.date)}</span>
                  <span className="hidden lg:inline">{validDate ? shortDate.format(date) : entry.date}</span>
                </time>
                {validDate && <span className="mt-0.5 hidden text-xs lg:block">{weekday.format(date)}</span>}
              </td>
              <td className="col-span-4 row-start-2 min-w-0">
                <button
                  className="block w-full min-w-0 rounded-lg text-left hover:text-pine after:absolute after:inset-0 after:content-['']"
                  onClick={() => actions.onShow(entry)}
                >
                  <span className="sr-only">View trip on {formatDate(entry.date)} </span>
                  <RouteSummary entry={entry} />
                </button>
              </td>
              <td className="col-span-4 row-start-3 min-w-0 truncate text-[13px] lg:text-sm">
                <div className="inline truncate font-medium lg:block">
                  {entry.clientsVisited || entry.description || "—"}
                </div>
                {entry.clientsVisited && entry.description && (
                  <div className="mt-0.5 inline truncate text-xs text-subtle lg:block lg:text-[13px]">
                    <span className="lg:hidden"> · </span>
                    {entry.description}
                  </div>
                )}
              </td>
              <td className="row-start-4 mt-1 font-semibold tabular-nums lg:text-right">
                <span className="block text-xs font-normal text-subtle lg:hidden">Miles</span>
                {formatMileage(entry.totalMiles)}
              </td>
              <td className="row-start-4 mt-1 text-center font-bold text-pine tabular-nums lg:text-right">
                <span className="block text-xs font-normal text-subtle lg:hidden">Claim</span>
                {formatCurrency(entry.totalClaim)}
              </td>
              <td className="col-span-2 row-start-4 mt-1 text-right font-medium tabular-nums">
                <span className="block text-xs font-normal text-subtle lg:hidden">Charge</span>
                {formatCurrency(entry.totalCharge)}
              </td>
              <td className="relative col-start-3 row-start-1 justify-self-end lg:pl-6!">
                <StatusBadge
                  label={`Claim status for ${formatDate(entry.date)}`}
                  status={entry.status || "draft"}
                  disabled={updatingStatus !== null}
                  onChange={(status) => onStatus(entry.id, status)}
                />
              </td>
              <td className="relative col-start-4 row-start-1 -mr-2 justify-self-end text-right lg:pl-0!">
                <TripMenu entry={entry} {...actions} />
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
