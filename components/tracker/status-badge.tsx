import { ChevronDown } from "lucide-react"
import { ENTRY_STATUS_OPTIONS } from "@/lib/mileage/trip-log"
import type { EntryStatus } from "@/lib/mileage/types"

const styles = {
  draft: "bg-[#f1f2f4] text-[#515f6a] [&_span]:bg-[#85929d]",
  submitted: "bg-[#eaf1ff] text-[#305c9b] [&_span]:bg-[#5489d7]",
  paid: "bg-[#e1f5e9] text-[#126746] [&_span]:bg-[#2c9b6f]",
}

export function StatusBadge({
  status,
  label,
  onChange,
  disabled,
}: {
  status: EntryStatus
  label: string
  onChange: (status: EntryStatus) => void
  disabled: boolean
}) {
  return (
    <label className="relative inline-flex min-h-11 items-center rounded-full text-xs font-semibold">
      <span className={`inline-flex items-center gap-1.5 rounded-full py-1.5 pr-2.5 pl-3 ${styles[status]}`}>
        <span className="size-1.5 rounded-full" />
        {ENTRY_STATUS_OPTIONS.find((item) => item.value === status)?.label}
        <ChevronDown className="size-3.5" aria-hidden />
      </span>
      <select
        className="absolute inset-0 size-full appearance-none rounded-full border border-transparent bg-transparent text-transparent outline-none hover:border-line focus-visible:ring-2 focus-visible:ring-pine disabled:cursor-wait"
        aria-label={label}
        disabled={disabled}
        value={status}
        onChange={(event) => onChange(event.target.value as EntryStatus)}
      >
        {ENTRY_STATUS_OPTIONS.map((option) => (
          <option className="bg-white text-ink" key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
