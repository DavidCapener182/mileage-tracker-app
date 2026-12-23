import { useState } from "react"
import * as Menu from "@radix-ui/react-dropdown-menu"
import * as Popover from "@radix-ui/react-popover"
import { Copy, Ellipsis, ListFilter, Loader2, RefreshCw, Settings2, Trash2, X } from "lucide-react"
import { DEFAULT_FILTERS, ENTRY_STATUS_OPTIONS, SORT_OPTIONS, type TripFilters } from "@/lib/mileage/trip-log"
import type { VisitFilter } from "@/lib/mileage/types"
import { Button, SearchBox, Select, useMenuAction } from "./controls"

export function TripToolbar({
  visits,
  filters,
  onChange,
  total,
  missing,
  hasHistory,
  onRepeat,
  onRefresh,
  onRates,
  onDeleteAll,
  refreshing,
}: {
  visits: Array<{ value: VisitFilter; label: string; count: number }>
  filters: TripFilters
  onChange: (filters: TripFilters) => void
  total: number
  missing: number
  hasHistory: boolean
  onRepeat: () => void
  onRefresh: () => void
  onRates: () => void
  onDeleteAll: () => void
  refreshing: boolean
}) {
  const [open, setOpen] = useState(false)
  const { afterClose, onCloseAutoFocus } = useMenuAction()
  const count =
    Number(filters.status !== "all") + Number(filters.missingPostcode) + Number(filters.order !== "newest")
  const update = (next: Partial<TripFilters>) => onChange({ ...filters, ...next })

  return (
    <>
      <div className="flex flex-col gap-3 px-4 pt-1 pb-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:py-0">
        <div role="group" aria-label="Visit filters" className="flex gap-4 border-b sm:gap-6 lg:border-b-0">
          {visits.map((option) => (
            <button
              type="button"
              key={option.value}
              aria-pressed={filters.visit === option.value}
              onClick={() => update({ visit: option.value })}
              className="group relative flex min-h-14 items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap text-subtle transition-colors hover:text-ink aria-pressed:text-pine aria-pressed:after:absolute aria-pressed:after:inset-x-0 aria-pressed:after:-bottom-px aria-pressed:after:h-[3px] aria-pressed:after:rounded-t-full aria-pressed:after:bg-pine sm:gap-2 sm:text-sm lg:min-h-[74px]"
            >
              {option.label}
              <span className="min-w-5 rounded-md bg-[#eff2f0] px-1.5 py-0.5 text-[11px] tabular-nums group-aria-pressed:bg-mist group-aria-pressed:text-pine max-[365px]:hidden sm:text-xs">
                {option.count}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 sm:gap-2.5">
          <SearchBox
            className="flex-1 lg:w-[15rem] max-[365px]:[&_input:placeholder-shown]:pr-1"
            label="Search trips"
            placeholder="Search trips…"
            value={filters.search}
            onChange={(search) => update({ search })}
          />
          <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger
              className="action action-secondary gap-1.5 px-3 data-[state=open]:border-pine aria-[expanded=true]:bg-mist"
              aria-label="Filters"
            >
              <ListFilter aria-hidden /> <span className="max-[420px]:hidden">Filters</span>
              {count > 0 && <span className="rounded-full bg-pine px-1.5 text-xs text-white">{count}</span>}
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="end"
                sideOffset={8}
                collisionPadding={12}
                className="menu-surface w-[min(19rem,92vw)] space-y-4 p-4"
                aria-label="Trip filters"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Trip filters</h2>
                  <Popover.Close className="icon-btn -my-2" aria-label="Close filters">
                    <X />
                  </Popover.Close>
                </div>
                <Select
                  label="Claim status"
                  placeholder={null}
                  value={filters.status}
                  options={[{ value: "all", label: "All statuses" }, ...ENTRY_STATUS_OPTIONS]}
                  onChange={(event) => update({ status: event.target.value as TripFilters["status"] })}
                />
                <Select
                  label="Sort by"
                  placeholder={null}
                  value={filters.order}
                  options={SORT_OPTIONS}
                  onChange={(event) => update({ order: event.target.value as TripFilters["order"] })}
                />
                <label className="flex min-h-10 cursor-pointer items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    className="size-[18px] accent-pine"
                    checked={filters.missingPostcode}
                    onChange={(event) => update({ missingPostcode: event.target.checked })}
                  />
                  Missing postcodes
                  <span className="ml-auto text-subtle">{missing}</span>
                </label>
                <div className="flex items-center justify-between gap-3 border-t pt-3">
                  <Button variant="ghost" className="px-2" onClick={() => onChange(DEFAULT_FILTERS)}>
                    Reset all
                  </Button>
                  <Button onClick={() => setOpen(false)}>
                    Show {total} {total === 1 ? "trip" : "trips"}
                  </Button>
                </div>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
          <Menu.Root>
            <Menu.Trigger className="icon-btn shrink-0 border bg-white" aria-label="More trip options">
              {refreshing ? <Loader2 className="animate-spin" /> : <Ellipsis />}
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content
                align="end"
                sideOffset={8}
                className="menu-surface min-w-52"
                onCloseAutoFocus={onCloseAutoFocus}
              >
                {hasHistory && (
                  <Menu.Item className="menu-item" onSelect={afterClose(onRepeat)}>
                    <Copy /> Repeat a trip
                  </Menu.Item>
                )}
                <Menu.Item className="menu-item" onSelect={afterClose(onRates)}>
                  <Settings2 /> Default rates
                </Menu.Item>
                <Menu.Item className="menu-item" disabled={refreshing} onSelect={onRefresh}>
                  <RefreshCw /> Refresh trips
                </Menu.Item>
                {hasHistory && (
                  <>
                    <Menu.Separator className="my-1 h-px bg-line" />
                    <Menu.Item className="menu-item text-red-700" onSelect={afterClose(onDeleteAll)}>
                      <Trash2 /> Delete all trips
                    </Menu.Item>
                  </>
                )}
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </div>
      {count > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t bg-paper/60 px-4 py-2 text-xs font-semibold sm:px-5">
          {filters.status !== "all" && (
            <button
              className="flex min-h-8 items-center gap-2 rounded-lg bg-mist px-2 text-pine"
              onClick={() => update({ status: "all" })}
            >
              {ENTRY_STATUS_OPTIONS.find((status) => status.value === filters.status)?.label}{" "}
              <X className="size-3.5" />
            </button>
          )}
          {filters.missingPostcode && (
            <button
              className="flex min-h-8 items-center gap-2 rounded-lg bg-amber-100 px-2 text-amber-900"
              onClick={() => update({ missingPostcode: false })}
            >
              Missing postcodes <X className="size-3.5" />
            </button>
          )}
          {filters.order !== "newest" && (
            <button
              className="flex min-h-8 items-center gap-2 rounded-lg bg-mist px-2 text-pine"
              onClick={() => update({ order: "newest" })}
            >
              {SORT_OPTIONS.find((sort) => sort.value === filters.order)?.label} <X className="size-3.5" />
            </button>
          )}
          <button
            className="ml-auto min-h-8 px-1 text-subtle hover:text-ink"
            onClick={() => onChange(DEFAULT_FILTERS)}
          >
            Clear all
          </button>
        </div>
      )}
    </>
  )
}
