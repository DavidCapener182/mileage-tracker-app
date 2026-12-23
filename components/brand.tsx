import Image from "next/image"

export function Brand() {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[1.125rem] font-bold tracking-[-0.035em] text-ink sm:text-xl">
      <Image priority src="/road-mark.svg" width={38} height={38} alt="" className="size-9 sm:size-[38px]" />
      <span>
        Mileage Tracker <span className="text-pine">Pro</span>
      </span>
    </span>
  )
}
