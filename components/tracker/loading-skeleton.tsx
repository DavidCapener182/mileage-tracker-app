export function LoadingSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading mileage">
      <div className="h-11 w-40 animate-pulse rounded-xl bg-line" />
      <div className="h-60 animate-pulse rounded-[20px] bg-[#dce9e3] md:h-48" />
      <div className="panel divide-y p-5">
        {[0, 1, 2].map((i) => (
          <div className="h-20 animate-pulse" key={i} />
        ))}
      </div>
    </div>
  )
}
