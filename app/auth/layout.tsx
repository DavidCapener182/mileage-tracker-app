import type { ReactNode } from "react"
import { Brand } from "@/components/brand"
import { RoadScene } from "@/components/road-scene"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-[1850px] grid-rows-[auto_auto_1fr] gap-6 px-6 pt-[max(env(safe-area-inset-top),1.5rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)] sm:px-10 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-0 lg:p-6">
      <header className="flex w-full max-w-[440px] items-center justify-self-center lg:mt-6 lg:max-w-none lg:pl-[6%]">
        <Brand />
      </header>
      <div className="relative h-[clamp(8rem,21dvh,13rem)] w-full max-w-[440px] overflow-hidden rounded-2xl bg-mist justify-self-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-full lg:min-h-[640px] lg:max-w-none lg:rounded-3xl">
        <RoadScene className="absolute inset-0 hidden size-full lg:block" />
        <RoadScene compact className="absolute inset-0 size-full lg:hidden" />
      </div>
      <div className="w-full max-w-[440px] justify-self-center sm:self-center sm:pb-8 lg:max-w-[480px] lg:px-10 lg:pt-10 lg:pb-24">
        {children}
      </div>
    </main>
  )
}
