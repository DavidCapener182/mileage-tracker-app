import type { LucideIcon } from "lucide-react"

export type Metric = { label: string; value: string; icon: LucideIcon; hint?: string }

export function KpiCard({ label, value, icon: Icon, hint }: Metric) {
  return (
    <div className="min-w-0 md:border-l md:border-white/20 md:pr-2 md:pl-3 lg:pl-[clamp(1rem,2.3vw,2.25rem)] md:first:border-0 md:first:pl-0">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-[#d0e7dc] sm:text-[13px] lg:text-sm">
        <Icon
          aria-hidden
          className="size-4 shrink-0 text-[#ace5c6] max-[366px]:hidden md:max-lg:hidden"
          strokeWidth={1.8}
        />
        {label}
      </dt>
      <dd className="mt-0.5 text-[clamp(1.25rem,6vw,1.75rem)] sm:mt-1 leading-[1.15] font-semibold tracking-[-0.035em] tabular-nums [overflow-wrap:anywhere] md:text-[clamp(1.4rem,2.35vw,2.125rem)]">
        {value}
      </dd>
      {hint && <dd className="mt-1 text-xs font-medium text-[#d0e7dc]">{hint}</dd>}
    </div>
  )
}
