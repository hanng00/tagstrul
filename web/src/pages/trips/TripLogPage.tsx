import { useMemo, useState } from "react"
import { Link, useLocation, useParams } from "react-router"
import { ChevronDown, ChevronLeft } from "lucide-react"
import type { Trip } from "@/types"
import { cn } from "@/lib/utils"
import { useRoutes, useTrips } from "@/lib/queries"
import { RouteStatsPanel } from "./RouteStatsPanel"
import { TrainLoader } from "@/components/ui/train-loader"
import { TripSheet } from "./TripSheet"
import { dayHeading, toneClass, tripChip, tripNote } from "./trip-format"

/**
 * One commute: the trip log and its stats, as two tabs under one header.
 * The tab follows the URL (/trips or /stats) so either can be linked to.
 */
export function CommutePage({ routeId: routeIdProp, initialTripId, tab: tabProp }: { routeId?: string; initialTripId?: string; tab?: "trips" | "stats" }) {
  const params = useParams()
  const location = useLocation()
  const routeId = (routeIdProp ?? params.routeId)!
  const [tab, setTab] = useState<"trips" | "stats">(tabProp ?? (location.pathname.endsWith("/stats") ? "stats" : "trips"))
  const route = useRoutes().data?.find((r) => r.routeId === routeId)

  return (
    <div className="flex flex-1 flex-col">
      <header className="app-padding pt-5">
        <Link to="/app/routes" className="-ml-1 inline-flex items-center text-[15px] text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-5" /> Pendlingar
        </Link>
        <h1 className="mt-2 text-[30px] leading-[1.1] font-extrabold tracking-tight">
          {route ? `${route.fromStation} – ${route.toStation}` : "Pendling"}
        </h1>
        <div className="mt-3 grid grid-cols-2 rounded-xl bg-muted p-1 text-[15px] font-semibold" role="tablist">
          {(["trips", "stats"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => {
                setTab(t)
                window.history.replaceState(null, "", location.pathname.replace(/\/(trips|stats)$/, `/${t}`))
              }}
              className={cn("rounded-lg py-1.5", tab === t ? "bg-background shadow-sm" : "text-muted-foreground")}
            >
              {t === "trips" ? "Resor" : "Statistik"}
            </button>
          ))}
        </div>
      </header>
      {tab === "trips" ? <TripLogPage routeId={routeId} initialTripId={initialTripId} /> : <RouteStatsPanel routeId={routeId} />}
    </div>
  )
}

/**
 * Every train on one commute, day by day, with the verdict we reached for each. It answers
 * "what happened to my trains?" and, by showing the ones that did not pay, "can I trust it?".
 */
export function TripLogPage({ routeId: routeIdProp, initialTripId }: { routeId?: string; initialTripId?: string }) {
  const params = useParams()
  const routeId = routeIdProp ?? params.routeId
  const { data, isLoading, error } = useTrips(routeId)
  const [all, setAll] = useState(false)
  const [onlyLate, setOnlyLate] = useState(false)
  const [openId, setOpenId] = useState<string | undefined>(initialTripId)

  const days = useMemo(() => {
    const shown = (data?.trips ?? []).filter(
      (t) => (all || t.mine) && (!onlyLate || t.cancelled || (t.delayMinutes ?? 0) >= 15)
    )
    const byDate = new Map<string, Trip[]>()
    for (const t of shown) byDate.set(t.date, [...(byDate.get(t.date) ?? []), t])
    return [...byDate.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, trips]) => ({ date, trips: trips.sort((a, b) => a.departurePlanned.localeCompare(b.departurePlanned)) }))
  }, [data, all, onlyLate])

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <TrainLoader size="md" />
      </div>
    )
  }
  if (error || !data) {
    return <p className="app-padding pt-10 text-[15px] text-destructive">Kunde inte hämta resorna.</p>
  }

  const mine = data.trips.filter((t) => t.mine)
  const paid = mine.filter((t) => t.verdict === "paid")
  const near = mine.filter((t) => t.verdict === "near")
  const open = data.trips.find((t) => t.tripId === openId) ?? null
  const watched = [data.watched.out, data.watched.back].filter(Boolean).join(" och ")

  return (
    <div className="flex flex-1 flex-col">
      <header className="app-padding">
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          {mine.length} av dina tåg senaste veckan.{" "}
          {paid.length > 0 && (
            <span className="font-semibold text-foreground">
              {paid.length === 1 ? "1 gav pengar" : `${paid.length} gav pengar`}
            </span>
          )}
          {paid.length > 0 && near.length > 0 && ", "}
          {near.length > 0 && `${near.length} var nära`}
          {paid.length + near.length > 0 && "."} {watched && `Du bevakar ${watched}.`}
        </p>
      </header>

      <div className="app-padding flex flex-wrap gap-2 pt-4">
        <Chip on={!all} onClick={() => setAll(false)}>Mina avgångar</Chip>
        <Chip on={all} onClick={() => setAll(true)}>Alla tåg</Chip>
        <Chip on={onlyLate} onClick={() => setOnlyLate(!onlyLate)}>Bara sena</Chip>
      </div>

      <div className="app-padding flex-1 pt-2 pb-8">
        {days.length === 0 && (
          <p className="mt-6 text-[15px] text-muted-foreground">Inga tåg att visa med de här valen.</p>
        )}
        {days.map((day) => (
          <Day key={day.date} date={day.date} trips={day.trips} folded={!all && !onlyLate} onOpen={setOpenId} />
        ))}
        {!all && (
          <button onClick={() => setAll(true)} className="mt-5 w-full py-2 text-center text-[15px] font-semibold text-primary">
            Saknas ett tåg? Visa alla tåg på sträckan
          </button>
        )}
      </div>

      <TripSheet trip={open} onClose={() => setOpenId(undefined)} />
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "h-9 rounded-full border px-3.5 text-[14px] font-medium transition-colors",
        on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-muted"
      )}
    >
      {children}
    </button>
  )
}

/** One day. A day where all of the user's trains were fine folds into a single line. */
function Day({ date, trips, folded, onOpen }: { date: string; trips: Trip[]; folded: boolean; onOpen: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const allFine = trips.every((t) => t.verdict === "onTime")
  const toClaim = trips.filter((t) => t.verdict === "paid" && t.delayId && !t.claimed).length

  return (
    <section className="mt-5">
      <h2 className="mb-1.5 flex justify-between px-1 text-[13px] font-semibold text-muted-foreground">
        <span>{dayHeading(date)}</span>
        {toClaim > 0 && <span className="text-destructive">{toClaim === 1 ? "1 att kräva" : `${toClaim} att kräva`}</span>}
      </h2>
      <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
        {folded && allFine && !expanded ? (
          <button
            onClick={() => setExpanded(true)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[15px] text-muted-foreground hover:bg-muted/50"
          >
            {trips.length === 1 ? "1 tåg, i tid" : `${trips.length} tåg, alla i tid`}
            <ChevronDown className="size-4" />
          </button>
        ) : (
          trips.map((t) => <TripRow key={t.tripId} trip={t} onOpen={() => onOpen(t.tripId)} />)
        )}
      </div>
    </section>
  )
}

function TripRow({ trip, onOpen }: { trip: Trip; onOpen: () => void }) {
  const chip = tripChip(trip)
  const late = trip.cancelled || (trip.delayMinutes ?? 0) >= 15
  return (
    <button
      onClick={onOpen}
      className="grid w-full grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50"
    >
      <span className={cn("text-base font-bold tabular-nums", trip.cancelled && "text-muted-foreground line-through")}>
        {trip.departurePlanned}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className={cn("truncate text-[15px]", late && "font-semibold")}>
          {trip.cancelled ? "Inställt" : trip.arrivalActual ? `Ankom ${trip.arrivalActual}` : `Ska ankomma ${trip.arrivalPlanned}`}
        </span>
        <span className="truncate text-[13px] text-muted-foreground">{tripNote(trip)}</span>
      </span>
      <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-bold whitespace-nowrap tabular-nums", toneClass[chip.tone])}>
        {chip.text}
      </span>
    </button>
  )
}
