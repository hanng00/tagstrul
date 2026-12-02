import { useEffect, useState, type ReactNode } from "react"
import { ArrowRight } from "lucide-react"
import { usePairStats } from "@/lib/queries"
import { cn } from "@/lib/utils"
import type { PairStats } from "@/types"
import { formatKr } from "./format"

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

/**
 * What a route is worth, from how its trains have run: "1 av 9 tåg gav pengar" and roughly
 * what a daily commuter got a month. Frequency is easier to picture than a share, and the kr
 * line is why anyone would bother. With `onPickTime`, the departures nearest `time` show
 * with their own record, so picking one is an informed choice.
 */
export function RouteWorth({ stats, size = "md", time, onPickTime }: { stats: PairStats; size?: "md" | "lg"; time?: string; onPickTime?: (time: string) => void }) {
  if (!stats.enoughData) {
    return (
      <div className="rounded-2xl bg-muted px-4 py-3">
        <p className="text-[15px] font-semibold">Vi har för lite data om sträckan än</p>
        <p className="text-[13px] text-muted-foreground">{stats.total.runs} tåg senaste tiden. Vi bevakar den ändå.</p>
      </div>
    )
  }
  const paying = stats.total.late + stats.total.cancelled
  const oneIn = paying > 0 ? Math.max(1, Math.round(stats.total.runs / paying)) : null
  const target = time ? minutes(time) : 7 * 60 + 30
  const chips = onPickTime
    ? [...stats.departures.out]
        .sort((a, b) => Math.abs(minutes(a.time) - target) - Math.abs(minutes(b.time) - target))
        .slice(0, 4)
        .sort((a, b) => a.time.localeCompare(b.time))
    : []
  const kr = stats.monthlyKr ?? 0

  return (
    <div className={cn("rounded-2xl bg-primary-soft", size === "lg" ? "px-5 py-5" : "px-4 py-3")}>
      {size === "lg" && kr > 0 ? (
        <>
          <p className="text-[44px] leading-none font-extrabold tracking-tight text-primary tabular-nums">~{formatKr(kr)}</p>
          <p className="mt-1.5 text-[17px] font-semibold">i månaden, om du pendlar varje dag</p>
          <p className="mt-0.5 text-[15px] text-muted-foreground">{oneIn ? `1 av ${oneIn} tåg var 20+ min sent eller inställt` : "Inget tåg var sent nog att ge pengar"}</p>
        </>
      ) : (
        <>
          <p className="text-[17px] font-extrabold tracking-tight">{oneIn ? `1 av ${oneIn} tåg gav pengar` : "Inget tåg gav pengar"}</p>
          {kr > 0 && (
            <p className="text-[15px]">
              Runt <span className="font-bold text-primary">{formatKr(kr)} i månaden</span> om du pendlar varje dag.
            </p>
          )}
        </>
      )}
      {chips.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {chips.map((d) => (
            <button
              key={d.time}
              type="button"
              onClick={() => onPickTime?.(d.time)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[13px] tabular-nums",
                time === d.time ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"
              )}
            >
              {d.time} · {d.paying} av {d.runs} sena
            </button>
          ))}
        </div>
      )}
      <p className={cn("text-[12px] text-muted-foreground", size === "lg" ? "mt-4" : "mt-2")}>
        {stats.total.runs} tåg åt båda hållen senaste {stats.days} dagarna, enligt Trafikverket. Räknat på {stats.reference.cardLabel} för{" "}
        {formatKr(stats.reference.cardPrice)}.
      </p>
    </div>
  )
}

/** RouteWorth for two stations, fetched. Nothing until both are real stations. */
export function PairWorth({ from, to, ...props }: { from: string; to: string } & Omit<Parameters<typeof RouteWorth>[0], "stats">) {
  const { data, isLoading, isError } = usePairStats(from, to)
  if (isLoading) return <div className={cn("animate-pulse rounded-2xl bg-muted", props.size === "lg" ? "h-[172px]" : "h-[88px]")} aria-label="Kollar sträckan" />
  if (isError || !data) return null
  return <RouteWorth stats={data} {...props} />
}

/** "Uppsala C" → "Uppsala" */
const short = (station: string) => station.replace(/ C$/, "")

/**
 * A few routes, one at a time, rolling on by themselves so a page shows what the app does
 * before anyone types. Tapping a route's name stops the rolling on that one.
 */
export function RouteRoller({
  routes,
  every = 4500,
  children,
}: {
  routes: { from: string; to: string }[]
  every?: number
  children: (route: { from: string; to: string }) => ReactNode
}) {
  const [index, setIndex] = useState(0)
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (held) return
    const t = setInterval(() => setIndex((i) => (i + 1) % routes.length), every)
    return () => clearInterval(t)
  }, [held, every, routes.length])
  const route = routes[index]

  return (
    <div className="rounded-2xl bg-card p-4" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
      <div role="tablist" aria-label="Sträckor" className="flex flex-wrap gap-1.5">
        {routes.map((r, i) => (
          <button
            key={`${r.from}-${r.to}`}
            type="button"
            role="tab"
            aria-selected={i === index}
            onClick={() => (setIndex(i), setHeld(true))}
            className={cn(
              "rounded-full px-3 py-1 text-[13px] font-semibold transition-colors",
              i === index ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {short(r.from)}
          </button>
        ))}
      </div>
      <p key={`${route.from}-${route.to}`} className="animate-fade-in mt-4 flex items-center gap-2 px-1 text-lg font-bold tracking-tight">
        {route.from} <ArrowRight className="size-4 text-muted-foreground" aria-label="till" /> {route.to}
      </p>
      <div key={index} className="animate-fade-in mt-3">
        {children(route)}
      </div>
    </div>
  )
}
