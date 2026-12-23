import { useState } from "react"
import { CarFront, Gauge, Milestone, MonitorSmartphone, Route, Wallet } from "lucide-react"
import { calculateKpis } from "@/lib/mileage/calculations"
import { isDateInClaimMonth } from "@/lib/mileage/date-ranges"
import { formatCurrency, formatMileage, formatMiles } from "@/lib/mileage/formatters"
import type { TrackerEntry } from "@/lib/mileage/types"
import { Input } from "./controls"
import { KpiSummary } from "./kpi-summary"

type Readings = { monthlyStartMileage: string; currentMileage: string; monthlyVehicleCost: string }

function loadReadings(key: string): Readings {
  let saved: Partial<Readings> | null = null
  try {
    saved = JSON.parse(localStorage.getItem(key) || "null")
  } catch {
    // Missing or unavailable storage should leave the calculator usable.
  }
  return {
    monthlyStartMileage: saved?.monthlyStartMileage || "",
    currentMileage: saved?.currentMileage || "",
    monthlyVehicleCost: saved?.monthlyVehicleCost || "",
  }
}

export function VehicleMileageView({
  userId,
  entries,
  month,
  onMonthChange,
}: {
  userId: string
  entries: TrackerEntry[]
  month: string
  onMonthChange: (month: string) => void
}) {
  const key = `mileage-insights:${userId}:${month}`
  const [readings, setReadings] = useState(() => loadReadings(key))
  const [storageError, setStorageError] = useState(false)
  const { monthlyStartMileage, currentMileage, monthlyVehicleCost } = readings
  const update = (patch: Partial<Readings>) => {
    const next = { ...readings, ...patch }
    setReadings(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }
  const { miles, reimbursement, trips } = calculateKpis(
    entries.filter((entry) => isDateInClaimMonth(entry.date, month)),
  )
  const hasReadings = !!monthlyStartMileage && !!currentMileage
  const total = Math.max(0, Number(currentMileage) - Number(monthlyStartMileage))
  const personal = Math.max(0, total - miles)
  const share = total > 0 ? (Number(monthlyVehicleCost) * miles) / total : 0
  const balance = reimbursement - share
  const proportion = total > 0 ? Math.min(100, (miles / total) * 100) : 0
  const warning = !hasReadings
    ? ""
    : Number(currentMileage) < Number(monthlyStartMileage)
      ? "The current odometer reading is lower than the starting reading."
      : miles > total
        ? "Business mileage exceeds the distance on your odometer. Check the readings and dates."
        : ""
  const compare = hasReadings && !!monthlyVehicleCost && !warning

  return (
    <div className="space-y-5 sm:space-y-6">
      <h1 className="page-title">Vehicle</h1>
      <KpiSummary
        month={month}
        onChange={onMonthChange}
        metrics={[
          { label: "Business miles", value: formatMileage(miles), icon: Milestone },
          { label: "Reimbursement", value: formatCurrency(reimbursement), icon: Wallet },
          { label: "Personal miles", value: hasReadings ? formatMileage(personal) : "—", icon: Route },
          { label: "Trips", value: String(trips), icon: CarFront },
        ]}
      />
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.15fr] lg:gap-6">
        <section className="panel space-y-5 p-5 sm:p-7">
          <h2 className="section-title flex items-center gap-2">
            <Gauge className="size-5 text-pine" /> Odometer &amp; costs
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Start odometer (mi)"
              type="number"
              min="0"
              value={monthlyStartMileage}
              onChange={(e) => update({ monthlyStartMileage: e.target.value })}
              placeholder="42100"
            />
            <Input
              label="Current odometer (mi)"
              type="number"
              min="0"
              value={currentMileage}
              onChange={(e) => update({ currentMileage: e.target.value })}
              placeholder="42640"
            />
            <Input
              className="sm:col-span-2"
              label="Monthly vehicle cost (£)"
              type="number"
              min="0"
              value={monthlyVehicleCost}
              onChange={(e) => update({ monthlyVehicleCost: e.target.value })}
              placeholder="400.00"
            />
          </div>
          <p role="status" className="flex items-center gap-2 text-[13px] text-subtle">
            <MonitorSmartphone aria-hidden className="size-4 shrink-0" />
            {storageError
              ? "This browser couldn't save your readings."
              : "Readings and costs are saved on this device only."}
          </p>
          {warning && (
            <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              {warning}
            </p>
          )}
        </section>
        <section className="panel p-5 sm:p-7">
          <h2 className="section-title">Mileage breakdown</h2>
          <div className="my-5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-subtle">Total vehicle miles</span>
              <strong className="text-2xl tracking-tight tabular-nums">
                {hasReadings ? formatMiles(total) : "—"}
              </strong>
            </div>
            <div className="mt-3 mb-4 h-3 overflow-hidden rounded-full bg-[#e1eae5]" aria-hidden>
              <div
                className="h-full rounded-full bg-pine transition-[width]"
                style={{ width: `${hasReadings ? proportion : 0}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-3 text-[13px] text-subtle">
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-pine" />
                Business · {formatMiles(miles)}
              </span>
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-[#c6d7ce]" />
                Personal · {hasReadings ? formatMiles(personal) : "—"}
              </span>
            </div>
          </div>
          <dl className="divide-y border-t text-sm tabular-nums">
            <div className="flex justify-between gap-3 py-4">
              <dt>Business cost share</dt>
              <dd className="font-bold">{compare ? formatCurrency(share) : "—"}</dd>
            </div>
            <div className="flex justify-between gap-3 pt-4">
              <dt>Claim vs cost</dt>
              <dd className={`font-bold ${compare && balance < 0 ? "text-red-700" : "text-pine"}`}>
                {compare ? formatCurrency(balance) : "—"}
              </dd>
            </div>
          </dl>
          {!compare && !warning && (
            <p className="mt-4 text-[13px] text-subtle">
              Enter both readings and your monthly cost to compare the business share with your claim.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
