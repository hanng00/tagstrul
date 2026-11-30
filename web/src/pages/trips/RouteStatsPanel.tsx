import { useState } from "react"
import type { RouteStats, RunBands } from "@/types"
import { cn } from "@/lib/utils"
import { useRouteStats } from "@/lib/queries"
import { TrainLoader } from "@/components/ui/train-loader"

/**
 * "Is my route bad, and which train should I take?" Trend and choice, nothing else.
 * Every figure is a count of trains in the log. No average delay: most trains are a minute
 * late and a few are ninety, so a mean misleads. Bands, and the median of the late ones.
 */
export function RouteStatsPanel({ routeId }: { routeId: string }) {
  const { data, isLoading, error } = useRouteStats(routeId)
  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <TrainLoader size="md" />
      </div>
    )
  }
  if (error || !data) return <p className="app-padding pt-8 text-[15px] text-destructive">Kunde inte hämta statistiken.</p>
  return <RouteStatsView stats={data} />
}

const paying = (b: RunBands) => b.late + b.cancelled

/** "1 av 15": easier to picture than 7 %, and it maps to "about twice a week". */
function oneIn(b: RunBands) {
  const p = paying(b)
  return p === 0 ? null : Math.max(1, Math.round(b.runs / p))
}

function period(stats: RouteStats) {
  if (!stats.since || !stats.until) return ""
  const fmt = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }).replace(/\.$/, "")
  return `${fmt(stats.since)} – ${fmt(stats.until)}`
}

export function RouteStatsView({ stats }: { stats: RouteStats }) {
  const [direction, setDirection] = useState<"out" | "back">("out")
  const n = oneIn(stats.total)
  const towards = direction === "out" ? stats.stations[1] : stats.stations[0]

  return (
    <div className="app-padding flex-1 pt-4 pb-8">
      <section>
        {stats.enoughData ? (
          <h2 className="text-[22px] leading-tight font-extrabold tracking-tight">
            {n ? `1 av ${n} tåg gav pengar` : "Inget tåg gav pengar"}
          </h2>
        ) : (
          <h2 className="text-[22px] leading-tight font-extrabold tracking-tight">Vi har för lite data än</h2>
        )}
        <p className="mt-1 text-[15px] text-muted-foreground">
          {stats.total.runs} tåg åt båda hållen, {period(stats)}.
          {stats.total.medianLateMinutes !== null && ` De sena var typiskt ${stats.total.medianLateMinutes} min sena.`}
        </p>
        <BandBar bands={stats.total} />
      </section>

      {stats.watched.length > 0 && (
        <section className="mt-7">
          <h3 className="text-sm font-bold">Dina avgångar</h3>
          <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border">
            {stats.watched.map((w) => (
              <li key={w.direction} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 px-4 py-3">
                <span className="text-[17px] font-bold tabular-nums">
                  {w.time ?? "Valda tåg"}{" "}
                  <span className="text-[13px] font-normal text-muted-foreground">
                    mot {(w.direction === "out" ? stats.stations[1] : stats.stations[0]).replace(/ C$/, "")}
                  </span>
                </span>
                <span className="text-[15px] font-semibold tabular-nums">
                  {w.paying} av {w.runs} sena
                </span>
                <span className="col-span-2 text-[13px] text-muted-foreground">
                  {w.medianLateMinutes !== null ? `Typiskt ${w.medianLateMinutes} min när den är sen. ` : ""}
                  {w.earned > 0 ? `Gav ${w.earned} kr.` : w.paying === 0 ? "Inga sena tåg ännu." : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-7">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-bold">Mot {towards.replace(/ C$/, "")}, per avgångstimme</h3>
          <button
            type="button"
            onClick={() => setDirection(direction === "out" ? "back" : "out")}
            className="text-[13px] font-semibold text-primary"
          >
            Byt riktning
          </button>
        </div>
        <p className="text-[13px] text-muted-foreground">Andel tåg 20+ min sena eller inställda</p>
        <HourChart hours={stats.byHour[direction]} />
      </section>

      {stats.months.length > 1 && (
        <section className="mt-7">
          <h3 className="text-sm font-bold">Per månad</h3>
          <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border">
            {stats.months.map((m) => {
              const both = sum(m.out, m.back)
              const k = oneIn(both)
              return (
                <li key={m.month} className="flex justify-between px-4 py-2.5 text-[15px]">
                  <span>{monthName(m.month)}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {k ? `1 av ${k}` : "Inga"} · {both.runs} tåg
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <p className="mt-6 text-[13px] text-muted-foreground">
        Källa Trafikverket. Vi räknar förseningen vid ankomst. Tåg som inte kommit fram än räknas inte.
      </p>
    </div>
  )
}

function sum(a: RunBands, b: RunBands): RunBands {
  return {
    runs: a.runs + b.runs,
    onTime: a.onTime + b.onTime,
    minor: a.minor + b.minor,
    late: a.late + b.late,
    cancelled: a.cancelled + b.cancelled,
    unknown: a.unknown + b.unknown,
    medianLateMinutes: null,
  }
}

function monthName(month: string) {
  const s = new Date(`${month}-15T12:00:00`).toLocaleDateString("sv-SE", { month: "long", year: "numeric" })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** The same four tones as the trip log chips: grey on time, amber near, red paid, dark red cancelled. */
const BANDS = [
  { key: "onTime", label: "I tid", sub: "≤5 min", fill: "bg-muted-foreground/35" },
  { key: "minor", label: "Sena", sub: "6–19 min", fill: "bg-amber-400 dark:bg-amber-500" },
  { key: "late", label: "Gav pengar", sub: "20+ min", fill: "bg-destructive" },
  { key: "cancelled", label: "Inställda", sub: "", fill: "bg-red-900 dark:bg-red-300" },
] as const

function BandBar({ bands }: { bands: RunBands }) {
  const total = bands.runs - bands.unknown
  if (total <= 0) return null
  return (
    <div className="mt-4">
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full" role="img" aria-label="Fördelning av tågen">
        {BANDS.map((b) =>
          bands[b.key] > 0 ? (
            <div key={b.key} className={b.fill} style={{ width: `${(bands[b.key] / total) * 100}%` }} title={`${b.label}: ${bands[b.key]} tåg`} />
          ) : null
        )}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
        {BANDS.map((b) => (
          <div key={b.key} className="flex items-center gap-2">
            <span className={cn("size-2.5 shrink-0 rounded-sm", b.fill)} aria-hidden />
            <dt className="text-muted-foreground">
              {b.label}
              {b.sub && ` (${b.sub})`}
            </dt>
            <dd className="ml-auto font-semibold tabular-nums">{bands[b.key]}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Hours with fewer trains than this get no bar: one late night train would read as 100 %. */
const MIN_HOUR_RUNS = 5

/** One bar per departure hour, height = share of trains that paid. Hover or tap for the counts. */
function HourChart({ hours }: { hours: RouteStats["byHour"]["out"] }) {
  const [active, setActive] = useState<number | null>(null)
  if (hours.length === 0) return <p className="mt-3 text-[15px] text-muted-foreground">Inga tåg än.</p>
  const max = Math.max(0.2, ...hours.filter((h) => h.runs >= MIN_HOUR_RUNS).map((h) => h.paying / h.runs))
  const shown = hours.find((h) => h.hour === active)
  return (
    <div className="mt-3">
      <p className="h-5 text-[13px] tabular-nums" aria-live="polite">
        {shown
          ? shown.runs < MIN_HOUR_RUNS
            ? `${String(shown.hour).padStart(2, "0")}-tåg: bara ${shown.runs} tåg, för få för en andel`
            : `${String(shown.hour).padStart(2, "0")}-tåg: ${shown.paying} av ${shown.runs} gav pengar (${Math.round((shown.paying / shown.runs) * 100)} %)`
          : <span className="text-muted-foreground">Tryck på en stapel</span>}
      </p>
      <div className="mt-1 flex h-28 items-end gap-[2px] border-b border-border">
        {hours.map((h) => {
          const share = h.runs >= MIN_HOUR_RUNS ? h.paying / h.runs : 0
          return (
            <button
              key={h.hour}
              type="button"
              onMouseEnter={() => setActive(h.hour)}
              onFocus={() => setActive(h.hour)}
              onClick={() => setActive(h.hour)}
              className="flex h-full min-w-0 flex-1 items-end"
              aria-label={`${h.hour}: ${h.paying} av ${h.runs} tåg gav pengar`}
            >
              <span
                className={cn(
                  "w-full rounded-t-[4px]",
                  share > 0 ? "bg-destructive" : "bg-muted-foreground/25",
                  active !== null && active !== h.hour && "opacity-50"
                )}
                style={{ height: share > 0 ? `${(share / max) * 100}%` : "2px" }}
              />
            </button>
          )
        })}
      </div>
      <div className="mt-1 flex gap-[2px] text-[11px] text-muted-foreground tabular-nums">
        {hours.map((h) => (
          <span key={h.hour} className="min-w-0 flex-1 text-center">
            {h.hour % 3 === 0 ? String(h.hour).padStart(2, "0") : ""}
          </span>
        ))}
      </div>
    </div>
  )
}
