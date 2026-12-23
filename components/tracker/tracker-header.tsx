import type { User } from "@supabase/supabase-js"
import * as Menu from "@radix-ui/react-dropdown-menu"
import { CarFront, ChevronDown, Cloud, CloudOff, Loader2, LogOut, MapPin, Route } from "lucide-react"
import { Brand } from "@/components/brand"

const navigation = [
  { id: "tracker", title: "My trips", icon: Route },
  { id: "vehicle", title: "Vehicle", icon: CarFront },
  { id: "locations", title: "Locations", icon: MapPin },
] as const

export type TrackerTab = (typeof navigation)[number]["id"]

export function TrackerHeader({
  user,
  activeTab,
  onChange,
  onSignOut,
  status,
}: {
  user: User | null
  activeTab: TrackerTab
  onChange: (tab: TrackerTab) => void
  onSignOut: () => void
  status: "connecting" | "connected" | "offline"
}) {
  const name = String(user?.user_metadata?.full_name || user?.email?.split("@")[0] || "")
  const initials = name
    .trim()
    .split(/[\s._-]+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
  const cloud = {
    connected: { text: "Cloud connected", icon: Cloud, color: "text-pine" },
    connecting: { text: "Connecting…", icon: Loader2, color: "text-subtle animate-spin" },
    offline: { text: "Live sync paused", icon: CloudOff, color: "text-amber-700" },
  }[status]

  return (
    <header className="tracker-header sticky top-0 z-30">
      <div className="workspace flex flex-wrap items-center justify-between gap-y-1 sm:pt-3 lg:pt-0">
        <Brand />
        <nav
          className="order-last flex h-12 w-full justify-between gap-2 sm:justify-start sm:gap-7 lg:order-none lg:h-[76px] lg:w-auto"
          aria-label="Main"
        >
          {navigation.map(({ id, title, icon: Icon }) => (
            <button
              key={id}
              aria-current={activeTab === id ? "page" : undefined}
              onClick={() => onChange(id)}
              className="relative flex items-center justify-center gap-1.5 text-[13px] font-semibold whitespace-nowrap text-subtle transition-colors hover:text-ink aria-[current=page]:text-pine aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:-bottom-px aria-[current=page]:after:h-[3px] aria-[current=page]:after:rounded-t-full aria-[current=page]:after:bg-pine sm:gap-2 sm:px-1 sm:text-sm"
            >
              <Icon aria-hidden className="size-[17px] max-[360px]:hidden sm:size-[18px]" />
              <span>
                {title}
                {id === "locations" && <span className="hidden sm:inline"> &amp; routes</span>}
              </span>
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3 sm:gap-5">
          <span
            role="status"
            className="flex items-center gap-2 text-[13px] font-medium text-subtle"
            title={cloud.text}
          >
            <cloud.icon aria-hidden className={`size-[18px] ${cloud.color}`} />
            <span className="max-sm:sr-only">{cloud.text}</span>
          </span>
          <span className="hidden h-6 w-px bg-line sm:block" />
          <Menu.Root>
            <Menu.Trigger
              className="flex min-h-11 items-center gap-2 rounded-lg"
              aria-label={initials ? `Account menu for ${initials}` : "Account menu"}
            >
              <span className="grid size-9 place-items-center rounded-full bg-[#daede3] text-[13px] font-bold text-pine-dark">
                {initials || "…"}
              </span>
              <ChevronDown aria-hidden className="hidden size-4 text-subtle sm:block" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content align="end" sideOffset={8} className="menu-surface min-w-52 max-w-[min(19rem,90vw)]">
                <Menu.Label className="px-3 py-2">
                  <span className="block truncate font-semibold">{user?.email || "Account"}</span>
                  <span className="mt-1 block text-xs text-subtle">
                    User ID {user?.id.slice(0, 8)} · {cloud.text}
                  </span>
                </Menu.Label>
                <Menu.Separator className="my-1 h-px bg-line" />
                <Menu.Item className="menu-item" onSelect={onSignOut}>
                  <LogOut /> Sign out
                </Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </div>
    </header>
  )
}
