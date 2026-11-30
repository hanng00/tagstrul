import { usePairStats } from "@/lib/queries"
import { cn } from "@/lib/utils"
import type { PairStats } from "@/types"

/**
 * What a route is worth, shown the moment both stations are picked and before we ask for a
 * card or bank details. Frequency ("1 av 15 tåg") is easier to picture than a share, and the
 * kr line is why anyone would bother. Departure chips carry their own record, so picking a
 * time is an informed choice.
 */
export function RoutePreview({
  from,
  to,
  time,
  onPickTime,
}: {
  from: string
  to: string
  time?: string
  onPickTime?: (time: string) => void
}) {
  const { data, isLoading, isError } = usePairStats(from, to)
  if (isError || (!isLoading && !data)) return null
  if (isLoading) {
    return <div className="h-[88px] animate-pulse rounded-2xl bg-muted" aria-label="Kollar sträckan" />
  }
  return <RoutePreviewCard stats={data!} time={time} onPickTime={onPickTime} />
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

export function RoutePreviewCard({ stats, time, onPickTime }: { stats: PairStats; time?: string; onPickTime?: (time: string) => void }) {
  const paying = stats.total.late + stats.total.cancelled
  const oneIn = paying > 0 ? Math.max(1, Math.round(stats.total.runs / paying)) : null

  if (!stats.enoughData) {
    return (
      <div className="rounded-2xl bg-muted px-4 py-3 text-[15px]">
        <p className="font-semibold">Vi har för lite data om sträckan än</p>
        <p className="text-[13px] text-muted-foreground">
          {stats.total.runs} tåg senaste tiden. Vi börjar bevaka den ändå.
        </p>
      </div>
    )
  }

  // Morning departures, or the ones around the time typed, with their record.
  const target = time ? minutes(time) : 7 * 60 + 30
  const chips = [...stats.departures.out]
    .sort((a, b) => Math.abs(minutes(a.time) - target) - Math.abs(minutes(b.time) - target))
    .slice(0, 4)
    .sort((a, b) => a.time.localeCompare(b.time))

  return (
    <div className="rounded-2xl bg-primary-soft px-4 py-3">
      <p className="text-[17px] font-extrabold tracking-tight">
        {oneIn ? `1 av ${oneIn} tåg gav pengar` : "Inget tåg gav pengar"}
      </p>
      {stats.monthlyKr !== null && stats.monthlyKr > 0 && (
        <p className="text-[15px]">
          Runt <span className="font-bold text-primary">{stats.monthlyKr} kr i månaden</span> om du pendlar varje dag.
        </p>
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
      <p className="mt-2 text-[12px] text-muted-foreground">
        {stats.total.runs} tåg åt båda hållen senaste {stats.days} dagarna, enligt Trafikverket. Räknat på{" "}
        {stats.reference.cardLabel} för {stats.reference.cardPrice.toLocaleString("sv-SE")} kr.
      </p>
    </div>
  )
}
