import { Link } from "react-router"
import { ChevronRight } from "lucide-react"
import { useQueries } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { queryKeys, useRoutes } from "@/lib/queries"
import { cn } from "@/lib/utils"
import type { Trip } from "@/types"
import { formatKr } from "./format"

/**
 * A receipt, not a dashboard: how many of the user's trains we checked this week, one square
 * per train. It matters most when the inbox is empty, where silence otherwise reads as "is it
 * even working?". The amber near miss is deliberate: it shows we saw a bad train and did not
 * pay it, which is the strongest sign the app is honest.
 */
export function WeekReceipt() {
  const routes = useRoutes().data ?? []
  const results = useQueries({
    queries: routes.map((r) => ({ queryKey: queryKeys.trips(r.routeId), queryFn: () => api.getTrips(r.routeId) })),
  })
  if (routes.length === 0 || results.some((q) => q.isLoading)) return null

  // A commuter's route home is often its own route, so the same train shows up in both logs.
  const seen = new Set<string>()
  const trips: Trip[] = []
  for (const q of results) {
    for (const t of q.data?.trips ?? []) {
      const key = `${t.date}|${t.train}|${t.fromStation}`
      if (!t.mine || !t.final || seen.has(key)) continue
      seen.add(key)
      trips.push(t)
    }
  }
  if (trips.length === 0) return null
  trips.sort((a, b) => a.date.localeCompare(b.date) || a.departurePlanned.localeCompare(b.departurePlanned))

  const paid = trips.filter((t) => t.verdict === "paid")
  const near = trips.filter((t) => t.verdict === "near")
  const sum = paid.reduce((s, t) => s + (t.compensation?.amount ?? 0), 0)
  const allClaimed = paid.length > 0 && paid.every((t) => t.claimed)

  return (
    <Link to={`/app/routes/${routes[0].routeId}/trips`} className="block rounded-2xl bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted-foreground">Senaste veckan kollade vi</p>
        <ChevronRight className="size-4 text-muted-foreground" />
      </div>
      <p className="mt-0.5 text-[22px] font-extrabold tracking-tight">
        {trips.length} av dina tåg
      </p>
      <div className="mt-2.5 flex flex-wrap gap-1" role="img" aria-label={`${trips.length} tåg: ${paid.length} gav pengar, ${near.length} nära, resten i tid`}>
        {trips.map((t) => (
          <span
            key={t.tripId}
            title={`${t.date} ${t.departurePlanned}`}
            className={cn(
              "size-4 rounded-[4px]",
              t.verdict === "paid" ? (t.cancelled ? "bg-red-900 dark:bg-red-300" : "bg-destructive")
                : t.verdict === "near" ? "bg-amber-400 dark:bg-amber-500"
                : "bg-muted-foreground/25"
            )}
          />
        ))}
      </div>
      <p className="mt-2.5 text-[15px] text-muted-foreground">
        {paid.length > 0 ? (
          <>
            <span className="font-semibold text-foreground">
              {paid.length === 1 ? "1 gav pengar" : `${paid.length} gav pengar`}, {formatKr(sum)}
            </span>
            {allClaimed ? ", allt krävt." : "."}
          </>
        ) : (
          "Inget tåg var 20 minuter sent."
        )}
        {near.length > 0 && ` ${near.length === 1 ? "1 var" : `${near.length} var`} nära gränsen.`}{" "}
        <span className="font-semibold text-primary">Se alla resor</span>
      </p>
    </Link>
  )
}
