import { RoadScene } from "@/components/road-scene"
import { ClaimPeriodSwitcher } from "./claim-period-switcher"
import { KpiCard, type Metric } from "./kpi-card"

export function KpiSummary({
  month,
  onChange,
  metrics,
}: {
  month: string
  onChange: (month: string) => void
  metrics: Metric[]
}) {
  return (
    <section
      className="relative isolate overflow-hidden rounded-[20px] bg-[#0d4138] p-4 text-white sm:p-7 lg:px-8"
      aria-label="Claim summary"
    >
      <div className="absolute top-0 right-0 -z-10 h-[6.5rem] w-[54%] max-w-[28rem] [mask-image:linear-gradient(to_right,transparent,black_56%)] sm:h-full sm:w-[42%]">
        <RoadScene
          compact
          className="size-full max-md:[mask-image:linear-gradient(to_top,transparent,black_38%)] sm:max-md:opacity-30"
        />
      </div>
      <ClaimPeriodSwitcher month={month} onChange={onChange} />
      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 md:mt-7 md:w-[76%] md:grid-cols-[1.05fr_1.3fr_1.2fr_.6fr] md:gap-0 lg:w-[70%]">
        {metrics.map((metric) => (
          <KpiCard key={metric.label} {...metric} />
        ))}
      </dl>
    </section>
  )
}
