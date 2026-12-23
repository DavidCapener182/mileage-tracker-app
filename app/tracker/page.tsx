"use client"

import { useState, useEffect, useMemo } from "react"
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"
import { seedInitialData } from "@/app/actions/seed-data"
import { Button } from "@/components/tracker/controls"
import { LoadingSkeleton } from "@/components/tracker/loading-skeleton"
import { TrackerHeader, type TrackerTab } from "@/components/tracker/tracker-header"
import { TrackerView } from "@/components/tracker/tracker-view"
import { VehicleMileageView } from "@/components/tracker/vehicle-mileage-view"
import { LocationsView } from "@/components/tracker/locations-view"
import { toast } from "@/hooks/use-toast"
import { getCurrentClaimMonthKey } from "@/lib/mileage/date-ranges"
import type {
  EntryStatus,
  SavedRoute,
  TrackerEntry as Entry,
  TrackerLocation as Location,
} from "@/lib/mileage/types"
import { createClient } from "@/lib/supabase/client"

const DEFAULT_ENTRY_STATUS: EntryStatus = "draft"
const normalizePostcode = (value: string | undefined | null) => (value || "").trim().toUpperCase()

type EntryRow = Entry &
  Partial<Record<`${"start" | "stop1" | "stop2" | "stop3" | "stop4" | "finish"}_postcode`, string | null>>
type DatabaseChange<Row> = { eventType: "INSERT" | "UPDATE" | "DELETE"; new: Row; old: { id: string } }

const normalizeEntry = (entry: EntryRow): Entry => ({
  ...entry,
  startPostcode: normalizePostcode(entry.startPostcode ?? entry.start_postcode),
  stop1Postcode: normalizePostcode(entry.stop1Postcode ?? entry.stop1_postcode),
  stop2Postcode: normalizePostcode(entry.stop2Postcode ?? entry.stop2_postcode),
  stop3Postcode: normalizePostcode(entry.stop3Postcode ?? entry.stop3_postcode),
  stop4Postcode: normalizePostcode(entry.stop4Postcode ?? entry.stop4_postcode),
  finishPostcode: normalizePostcode(entry.finishPostcode ?? entry.finish_postcode),
  status: (entry.status || DEFAULT_ENTRY_STATUS) as EntryStatus,
})

const entryToDatabasePayload = (entry: Partial<Entry>) => {
  const { startPostcode, stop1Postcode, stop2Postcode, stop3Postcode, stop4Postcode, finishPostcode, ...rest } =
    entry

  const payload: Record<string, unknown> = {
    ...rest,
  }

  if ("startPostcode" in entry) payload.start_postcode = normalizePostcode(startPostcode) || null
  if ("stop1Postcode" in entry) payload.stop1_postcode = normalizePostcode(stop1Postcode) || null
  if ("stop2Postcode" in entry) payload.stop2_postcode = normalizePostcode(stop2Postcode) || null
  if ("stop3Postcode" in entry) payload.stop3_postcode = normalizePostcode(stop3Postcode) || null
  if ("stop4Postcode" in entry) payload.stop4_postcode = normalizePostcode(stop4Postcode) || null
  if ("finishPostcode" in entry) payload.finish_postcode = normalizePostcode(finishPostcode) || null
  if ("status" in entry) payload.status = entry.status || DEFAULT_ENTRY_STATUS

  return payload
}

export default function MileageTrackerPage() {
  const [user, setUser] = useState<User | null>(null)
  const [activeTab, setActiveTab] = useState<TrackerTab>("tracker")
  const [month, setMonth] = useState(getCurrentClaimMonthKey)
  const [loadFailed, setLoadFailed] = useState(false)
  const [syncStatus, setSyncStatus] = useState<"connecting" | "connected" | "offline">("connecting")
  const [locations, setLocations] = useState<Location[]>([])
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasCheckedSeed, setHasCheckedSeed] = useState(false)
  const router = useRouter()

  const supabase = useMemo(() => createClient(), [])

  // Auth check
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      const currentUser = session?.user || null
      // Only update user if the ID has changed to prevent unnecessary re-renders/fetches
      setUser((prevUser: User | null) => {
        if (prevUser?.id === currentUser?.id) return prevUser
        return currentUser
      })
      if (!currentUser) {
        router.push("/auth/login")
      }
    })

    supabase.auth
      .getUser()
      .then(({ data: { user }, error }: { data: { user: User | null }; error: Error | null }) => {
        // Invalid/expired refresh token – sign out and force re-login
        if (error) {
          const isRefreshTokenError =
            error.message?.includes("Refresh Token") ||
            error.message?.includes("refresh_token") ||
            error.message?.includes("invalid_refresh_token")
          if (isRefreshTokenError) {
            supabase.auth.signOut().finally(() => router.push("/auth/login"))
            return
          }
        }
        if (!user) {
          router.push("/auth/login")
        } else {
          setUser((prevUser: User | null) => {
            if (prevUser?.id === user.id) return prevUser
            return user
          })
        }
      })

    return () => subscription.unsubscribe()
  }, [router, supabase])

  useEffect(() => {
    if (!user) return

    let active = true
    const fetchData = async () => {
      setIsLoading(true)

      const [locationsRes, routesRes, entriesRes] = await Promise.all([
        supabase.from("mt_locations").select("*").order("name"),
        supabase.from("mt_saved_routes").select("*").order("from", { ascending: true }),
        supabase
          .from("mt_entries")
          .select("*")
          .order("date", { ascending: false })
          .order("createdat", { ascending: false }),
      ])

      if (!active) return
      setLoadFailed(!!(locationsRes.error || routesRes.error || entriesRes.error))
      if (locationsRes.data) setLocations(locationsRes.data)
      if (routesRes.data) setSavedRoutes(routesRes.data)
      if (entriesRes.data) setEntries(entriesRes.data.map(normalizeEntry))

      setIsLoading(false)
    }

    fetchData()

    const channel = supabase
      .channel("db_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mt_locations" },
        (payload: DatabaseChange<Location>) => {
          if (payload.eventType === "INSERT") {
            setLocations((prev) => {
              if (prev.some((loc) => loc.id === payload.new.id)) return prev
              return [...prev, payload.new as Location].sort((a, b) => a.name.localeCompare(b.name))
            })
          } else if (payload.eventType === "DELETE") {
            setLocations((prev) => prev.filter((loc) => loc.id !== payload.old.id))
          } else if (payload.eventType === "UPDATE") {
            setLocations((prev) => prev.map((loc) => (loc.id === payload.new.id ? (payload.new as Location) : loc)))
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mt_saved_routes" },
        (payload: DatabaseChange<SavedRoute>) => {
          if (payload.eventType === "INSERT") {
            setSavedRoutes((prev) => {
              if (prev.some((route) => route.id === payload.new.id)) return prev
              return [...prev, payload.new as SavedRoute].sort((a, b) => a.from.localeCompare(b.from))
            })
          } else if (payload.eventType === "DELETE") {
            setSavedRoutes((prev) => prev.filter((route) => route.id !== payload.old.id))
          } else if (payload.eventType === "UPDATE") {
            setSavedRoutes((prev) =>
              prev.map((route) => (route.id === payload.new.id ? (payload.new as SavedRoute) : route)),
            )
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mt_entries" },
        (payload: DatabaseChange<EntryRow>) => {
          if (payload.eventType === "INSERT") {
            setEntries((prev) => {
              if (prev.some((entry) => entry.id === payload.new.id)) return prev
              const newEntry = normalizeEntry(payload.new)
              return [newEntry, ...prev]
            })
          } else if (payload.eventType === "DELETE") {
            setEntries((prev) => prev.filter((entry) => entry.id !== payload.old.id))
          } else if (payload.eventType === "UPDATE") {
            setEntries((prev) =>
              prev.map((entry) => (entry.id === payload.new.id ? normalizeEntry(payload.new) : entry)),
            )
          }
        },
      )
      .subscribe((status: string) => {
        if (active) setSyncStatus(status === "SUBSCRIBED" ? "connected" : "offline")
      })

    return () => {
      active = false
      channel.unsubscribe()
    }
  }, [user, supabase])

  useEffect(() => {
    if (!user || hasCheckedSeed || isLoading || loadFailed) return

    const checkAndSeed = async () => {
      const { data, error } = await supabase.from("mt_entries").select("id").limit(1)

      if (error || !data) {
        console.error("Unable to check existing trips:", error)
        toast({
          title: "Unable to check existing trips",
          description: "Initial data was not added. Reload the page to try again.",
          variant: "destructive",
        })
        setHasCheckedSeed(true)
        return
      }

      if (data.length === 0) {
        const result = await seedInitialData()
        if (result.success) {
          // Refresh data after seeding
          const [locationsRes, routesRes, entriesRes] = await Promise.all([
            supabase.from("mt_locations").select("*").order("name"),
            supabase.from("mt_saved_routes").select("*").order("from", { ascending: true }),
            supabase
              .from("mt_entries")
              .select("*")
              .order("date", { ascending: false })
              .order("createdat", { ascending: false }),
          ])

          if (locationsRes.data) setLocations(locationsRes.data)
          if (routesRes.data) setSavedRoutes(routesRes.data)
          if (entriesRes.data) setEntries(entriesRes.data.map(normalizeEntry))
        } else {
          toast({
            title: "Unable to add initial data",
            description: result.error || "Reload the page to try again.",
            variant: "destructive",
          })
        }
      }
      setHasCheckedSeed(true)
    }

    checkAndSeed()
  }, [user, hasCheckedSeed, isLoading, loadFailed, supabase])

  // --- CRUD Actions ---
  const handleAddLocation = async (newLoc: Omit<Location, "id">) => {
    if (!user) throw new Error("Not authenticated")
    const { data, error } = await supabase
      .from("mt_locations")
      .insert({ ...newLoc, userid: user.id })
      .select()
    if (error) throw error
    if (data?.length) {
      setLocations((prev) =>
        prev.some((item) => item.id === data[0].id)
          ? prev
          : [...prev, data[0] as Location].sort((a, b) => a.name.localeCompare(b.name)),
      )
    }
  }

  const handleDeleteLocation = async (id: string) => {
    const { error } = await supabase.from("mt_locations").delete().eq("id", id)
    if (error) throw error
    setLocations((prev) => prev.filter((loc) => loc.id !== id))
  }

  const handleAddRoute = async (newRoute: { from: string; to: string; distance: string }) => {
    if (!user) throw new Error("Not authenticated")
    const { data, error } = await supabase
      .from("mt_saved_routes")
      .insert({ ...newRoute, userid: user.id })
      .select()
    if (error) throw error
    if (data?.length) {
      setSavedRoutes((prev) =>
        prev.some((item) => item.id === data[0].id)
          ? prev
          : [...prev, data[0] as SavedRoute].sort((a, b) => a.from.localeCompare(b.from)),
      )
    }
  }

  const handleUpdateRoute = async (id: string, updatedRoute: { from: string; to: string; distance: string }) => {
    const { data, error } = await supabase
      .from("mt_saved_routes")
      .update({ ...updatedRoute, updatedat: new Date().toISOString() })
      .eq("id", id)
      .select()
    if (error) throw error
    if (data?.length) {
      setSavedRoutes((prev) => prev.map((route) => (route.id === id ? (data[0] as SavedRoute) : route)))
    }
  }

  const handleDeleteRoute = async (id: string) => {
    const { error } = await supabase.from("mt_saved_routes").delete().eq("id", id)
    if (error) throw error
    setSavedRoutes((prev) => prev.filter((route) => route.id !== id))
  }

  const handleAddEntry = async (entry: Omit<Entry, "id" | "createdat">) => {
    if (!user) throw new Error("User not authenticated")

    const dataToInsert = {
      ...entryToDatabasePayload(entry),
      userid: user.id,
    }

    const { data, error } = await supabase.from("mt_entries").insert([dataToInsert]).select()

    if (error) throw error

    if (data && data.length > 0) {
      const { data: freshEntries } = await supabase
        .from("mt_entries")
        .select("*")
        .order("date", { ascending: false })
        .order("createdat", { ascending: false })

      if (freshEntries) {
        setEntries(freshEntries.map(normalizeEntry))
      } else {
        const added = normalizeEntry(data[0])
        setEntries((prev) => (prev.some((item) => item.id === added.id) ? prev : [added, ...prev]))
      }
    }
  }

  const handleUpdateEntry = async (id: string, updatedData: Partial<Entry>) => {
    const { data, error } = await supabase
      .from("mt_entries")
      .update({ ...entryToDatabasePayload(updatedData), updatedat: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single()
    if (error) throw error
    setEntries((prev) => prev.map((entry) => (entry.id === id ? normalizeEntry(data) : entry)))
  }

  // Keep the current list intact if the delete request fails while offline.
  const handleDeleteEntry = async (id: string) => {
    const { error } = await supabase.from("mt_entries").delete().eq("id", id)
    if (error) throw error
    setEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  const handleDeleteAllEntries = async () => {
    if (!user) throw new Error("You must be logged in to delete entries.")
    const { error } = await supabase.from("mt_entries").delete().eq("userid", user.id)
    if (error) throw error
    setEntries([])
  }

  const handleRefreshEntries = async () => {
    const { data, error } = await supabase
      .from("mt_entries")
      .select("*")
      .order("date", { ascending: false })
      .order("createdat", { ascending: false })

    if (error) throw error
    if (data) {
      setEntries(data.map(normalizeEntry))
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push("/auth/login")
  }

  const changeTab = (tab: TrackerTab) => {
    setActiveTab(tab)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <TrackerHeader
        user={user}
        activeTab={activeTab}
        onChange={changeTab}
        onSignOut={handleSignOut}
        status={loadFailed ? "offline" : syncStatus}
      />
      <main className="workspace pt-5 pb-[calc(env(safe-area-inset-bottom)+6.5rem)] sm:pt-8 sm:pb-[calc(env(safe-area-inset-bottom)+3rem)]">
        {isLoading || !user ? (
          <LoadingSkeleton />
        ) : loadFailed ? (
          <div role="alert" className="panel space-y-3 p-8">
            <h1 className="section-title">Could not load your mileage</h1>
            <p className="text-sm text-subtle">Check your connection and try again.</p>
            <Button onClick={() => window.location.reload()}>
              <RefreshCw /> Retry
            </Button>
          </div>
        ) : activeTab === "tracker" ? (
          <TrackerView
            key={user.id}
            userId={user.id}
            month={month}
            onMonthChange={setMonth}
            locations={locations}
            savedRoutes={savedRoutes}
            entries={entries}
            onAddLocation={handleAddLocation}
            onAddEntry={handleAddEntry}
            onUpdateEntry={handleUpdateEntry}
            onDeleteEntry={handleDeleteEntry}
            onDeleteAll={handleDeleteAllEntries}
            onRefresh={handleRefreshEntries}
            onOpenLocationsTab={() => changeTab("locations")}
          />
        ) : activeTab === "vehicle" ? (
          <VehicleMileageView
            key={user.id + month}
            userId={user.id}
            entries={entries}
            month={month}
            onMonthChange={setMonth}
          />
        ) : (
          <LocationsView
            locations={locations}
            savedRoutes={savedRoutes}
            onAddLocation={handleAddLocation}
            onDeleteLocation={handleDeleteLocation}
            onAddRoute={handleAddRoute}
            onUpdateRoute={handleUpdateRoute}
            onDeleteRoute={handleDeleteRoute}
          />
        )}
      </main>
    </div>
  )
}
