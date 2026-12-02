import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { queryKeys } from "@/lib/queries"
import { cn } from "@/lib/utils"
import { formatDay } from "@/pages/home/format"
import type { Route, Trip } from "@/types"
import { SegmentedControl } from "./buttons"
import { Panel } from "./lists"
import { DirectionIcon } from "./trains"

const isLate = (t: Trip) => t.cancelled || (t.delayMinutes ?? 0) >= 20

/**
 * The week on one commute: your own departures (Mina), or every train on the line as small
 * squares (Alla). Late is red; yours are darker. Reads the same trip log as Resor.
 */
export function WeekTrains({ route, days: maxDays = 4 }: { route: Route; days?: number }) {
  const [view, setView] = useState<"mine" | "all">("mine")
  const { data } = useQuery({ queryKey: queryKeys.trips(route.routeId), queryFn: () => api.getTrips(route.routeId) })
  const trips = data?.trips ?? []
  const days = [...new Set(trips.map((t) => t.date))].sort().slice(-maxDays)

  return (
    <Panel>
      <SegmentedControl
        label="Visa"
        value={view}
        onChange={setView}
        options={[
          { value: "mine", label: "Mina avgångar" },
          { value: "all", label: "Alla avgångar" },
        ]}
      />
      {view === "mine" ? <Mine days={days} trips={trips} /> : <All days={days} trips={trips} />}
    </Panel>
  )
}

function dayLabel(day: string) {
  const full = formatDay(day)
  if (!/\d/.test(full)) return full
  return new Date(day).toLocaleDateString("sv-SE", { weekday: "short", day: "numeric" }).replace(".", "")
}

function Mine({ days, trips }: { days: string[]; trips: Trip[] }) {
  return (
    <ul className="mt-3 divide-y divide-border">
      {days.map((day) => (
        <li key={day} className="grid grid-cols-[4rem_1fr_1fr] items-center gap-1.5 py-2.5">
          <span className="text-[13px] font-medium text-muted-foreground first-letter:uppercase">{dayLabel(day)}</span>
          <Departure trip={trips.find((t) => t.date === day && t.direction === "out" && t.mine)} dir="out" />
          <Departure trip={trips.find((t) => t.date === day && t.direction === "back" && t.mine)} dir="back" />
        </li>
      ))}
    </ul>
  )
}

function Departure({ trip, dir }: { trip?: Trip; dir: "out" | "back" }) {
  if (!trip) {
    return (
      <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <DirectionIcon dir={dir} size="sm" /> –
      </span>
    )
  }
  const late = isLate(trip)
  const near = !late && (trip.delayMinutes ?? 0) >= 15
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[15px] tabular-nums">
      <span className="text-muted-foreground"><DirectionIcon dir={dir} size="sm" /></span>
      <span className="font-semibold">{trip.departurePlanned}</span>
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", late ? "bg-destructive" : near ? "bg-chart-4" : "bg-primary/60")} />
      <span className={cn("whitespace-nowrap text-[13px]", late ? "font-semibold text-destructive" : "text-muted-foreground")}>
        {trip.cancelled ? "inställt" : (trip.delayMinutes ?? 0) > 0 ? `+${trip.delayMinutes}` : "i tid"}
      </span>
    </span>
  )
}

function All({ days, trips }: { days: string[]; trips: Trip[] }) {
  return (
    <div className="mt-3">
      <ul className="space-y-3">
        {days.map((day) => (
          <li key={day}>
            <p className="text-[13px] font-medium text-muted-foreground first-letter:uppercase">{formatDay(day)}</p>
            {(["out", "back"] as const).map((dir) => (
              <div key={dir} className="mt-1 flex items-center gap-2">
                <span className="text-muted-foreground"><DirectionIcon dir={dir} size="sm" /></span>
                <div className="flex flex-wrap gap-[3px]">
                  {trips
                    .filter((t) => t.date === day && t.direction === dir)
                    .sort((a, b) => a.departurePlanned.localeCompare(b.departurePlanned))
                    .map((t) => (
                      <span
                        key={t.tripId}
                        title={`${t.departurePlanned} tåg ${t.train}${t.cancelled ? ", inställt" : t.delayMinutes ? `, ${t.delayMinutes} min` : ""}`}
                        className={cn(
                          "size-3 rounded-[3px]",
                          isLate(t) ? (t.mine ? "bg-destructive" : "bg-destructive/40") : t.mine ? "bg-foreground/70" : "bg-muted-foreground/20"
                        )}
                      />
                    ))}
                </div>
              </div>
            ))}
          </li>
        ))}
      </ul>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
        <Key className="bg-foreground/70" label="Ditt tåg" />
        <Key className="bg-muted-foreground/20" label="Annat tåg" />
        <Key className="bg-destructive/40" label="20+ min sent eller inställt" />
      </p>
    </div>
  )
}

function Key({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={cn("size-2.5 rounded-[2px]", className)} />
      {label}
    </span>
  )
}
