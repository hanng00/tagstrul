import { useMemo, useState } from "react"
import { Link } from "react-router"
import { useMutation, useQuery } from "@tanstack/react-query"
import { ArrowLeft, Download, RefreshCw } from "lucide-react"
import { request, ApiError } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { TrainLoader } from "@/components/ui/train-loader"

interface DayManifest {
  date: string
  announcements: number
  stations: number
  partial: boolean
  settledAt: string
  trigger: "schedule" | "backfill"
  bytes: number
}

interface ArchiveDay {
  date: string
  manifest: DayManifest | null
  changeFiles: number
  fetchable: boolean
  downloadUrl?: string
}

interface ArchiveStatus {
  today: string
  oldestFetchable: string
  changes: {
    lastChangeId?: string
    lastPollAt?: string
    lastCount?: number
    lastError?: string
    lastErrorAt?: string
  }
  days: ArchiveDay[]
  stations: { signature: string; name: string }[]
  generatedAt: string
}

interface TrainRun {
  train: string
  product?: string
  owner?: string
  departurePlanned: string
  departureActual?: string
  departureEstimated?: string
  arrivalPlanned: string
  arrivalActual?: string
  arrivalEstimated?: string
  delayMinutes: number | null
  cancelled: boolean
  final: boolean
  deviations: string[]
}

interface RunsResult {
  date: string
  from: { signature: string; name: string }
  to: { signature: string; name: string }
  summary: {
    runs: number
    onTime: number
    minor: number
    late: number
    cancelled: number
    unknown: number
    medianLateMinutes: number | null
  }
  runs: TrainRun[]
}

const time = (iso?: string) => (iso ? iso.slice(11, 16) : "–")

function minutesAgo(iso?: string) {
  if (!iso) return null
  return Math.round((Date.now() - new Date(iso).getTime()) / 60000)
}

function dayLabel(date: string) {
  const s = new Date(`${date}T12:00:00`).toLocaleDateString("sv-SE", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Days we asked to fetch whose new file has not landed yet (gives up after 15 minutes). */
function pendingDates(requested: Record<string, number>, status?: ArchiveStatus) {
  return Object.entries(requested)
    .filter(([date, at]) => {
      const m = status?.days.find((d) => d.date === date)?.manifest
      const landed = m && new Date(m.settledAt).getTime() >= at - 5_000
      return !landed && Date.now() - at < 15 * 60_000
    })
    .map(([date]) => date)
}

/**
 * Admin view of the raw train archive: is it recording, which days are settled,
 * backfill the ones Trafikverket still has, and look at any route on any settled day.
 */
export function AdminDataPage() {
  const [requested, setRequested] = useState<Record<string, number>>({})

  const status = useQuery({
    queryKey: ["admin", "archive"],
    queryFn: () => request<ArchiveStatus>("/admin/archive"),
    retry: false,
    refetchInterval: (query) => (pendingDates(requested, query.state.data).length > 0 ? 10_000 : 60_000),
  })
  const queued = new Set(pendingDates(requested, status.data))

  const backfill = useMutation({
    mutationFn: (dates: string[]) =>
      request<{ queued: string[]; skipped: string[] }>("/admin/archive/backfill", {
        method: "POST",
        body: JSON.stringify({ dates }),
      }),
    onSuccess: (res) => {
      const now = Date.now()
      setRequested((q) => ({ ...q, ...Object.fromEntries(res.queued.map((d) => [d, now])) }))
    },
  })


  if (status.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <TrainLoader size="md" />
      </div>
    )
  }

  if (status.error || !status.data) {
    const forbidden = status.error instanceof ApiError && status.error.statusCode === 403
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background p-4">
        <p className="text-sm text-destructive">
          {forbidden ? "Ditt konto har inte adminbehörighet." : (status.error as Error)?.message ?? "Kunde inte hämta"}
        </p>
        <button onClick={() => status.refetch()} className="rounded-lg bg-muted px-4 py-2 text-sm font-medium">
          Försök igen
        </button>
      </div>
    )
  }

  const data = status.data
  // Days that can never be fetched again and have nothing stored are folded into one line.
  const visibleDays = data.days.filter((d) => d.manifest || d.fetchable || d.changeFiles > 0)
  const lost = data.days.length - visibleDays.length
  const missing = data.days.filter((d) => d.fetchable && (!d.manifest || d.manifest.partial) && d.date !== data.today)

  return (
    <div className="min-h-svh bg-background">
      <header className="app-padding pt-6 pb-4">
        <Link to="/admin" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Admin
        </Link>
        <div className="mt-2 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Tågdata</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Alla tåg i Sverige från Trafikverket. De sparar bara cirka 3 dagar, så det vi inte har hämtat
              före {dayLabel(data.oldestFetchable).toLowerCase()} går inte att få tillbaka.
            </p>
          </div>
          <button
            onClick={() => status.refetch()}
            disabled={status.isFetching}
            aria-label="Uppdatera"
            className="flex btn-icon-touch shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={cn("size-4", status.isFetching && "animate-spin")} />
          </button>
        </div>
      </header>

      <div className="app-padding space-y-6 pb-10">
        <Health changes={data.changes} />

        <section className="rounded-2xl bg-card">
          <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
            <h2 className="text-base font-bold">Dagar</h2>
            {missing.length > 0 && (
              <button
                onClick={() => backfill.mutate(missing.map((d) => d.date))}
                disabled={backfill.isPending}
                className="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                Hämta {missing.length === 1 ? "1 dag" : `${missing.length} dagar`}
              </button>
            )}
          </div>
          {backfill.error && (
            <p className="px-4 pb-2 text-sm text-destructive">{(backfill.error as Error).message}</p>
          )}
          <ul className="divide-y divide-border">
            {visibleDays.map((day) => (
              <DayRow
                key={day.date}
                day={day}
                today={data.today}
                queued={queued.has(day.date)}
                onFetch={() => backfill.mutate([day.date])}
                busy={backfill.isPending}
              />
            ))}
          </ul>
          {lost > 0 && (
            <p className="border-t border-border px-4 py-2.5 text-sm text-muted-foreground">
              {lost === 1 ? "1 äldre dag" : `${lost} äldre dagar`} utan data, från innan insamlingen startade.
            </p>
          )}
          <p className="px-4 py-3 text-xs text-muted-foreground">
            Gårdagen hämtas automatiskt 04:30 varje morgon. Ladda ner en dag och öppna den i DuckDB:{" "}
            <code className="rounded bg-muted px-1">select * from read_json_auto('announcements.jsonl.gz')</code>
          </p>
        </section>

        <Explorer status={data} />
      </div>
    </div>
  )
}

function Health({ changes }: { changes: ArchiveStatus["changes"] }) {
  const ago = minutesAgo(changes.lastPollAt)
  const failing = changes.lastErrorAt && (!changes.lastPollAt || changes.lastErrorAt > changes.lastPollAt)
  const level = ago === null || failing || ago > 60 ? "bad" : ago > 15 ? "warn" : "ok"
  return (
    <section className="flex items-start gap-3 rounded-2xl bg-card p-4">
      <span
        className={cn(
          "mt-1.5 size-2.5 shrink-0 rounded-full",
          level === "ok" && "bg-primary",
          level === "warn" && "bg-amber-500",
          level === "bad" && "bg-destructive"
        )}
      />
      <div className="min-w-0">
        <p className="font-semibold">
          {ago === null
            ? "Insamlingen har inte startat"
            : level === "ok"
              ? "Spelar in"
              : "Insamlingen verkar ha stannat"}
        </p>
        <p className="text-sm text-muted-foreground">
          {ago !== null && `Senaste hämtning för ${ago} min sedan, ${changes.lastCount ?? 0} ändringar. `}
          {failing && `Fel: ${changes.lastError}`}
        </p>
      </div>
    </section>
  )
}

function DayRow({
  day,
  today,
  queued,
  onFetch,
  busy,
}: {
  day: ArchiveDay
  today: string
  queued: boolean
  onFetch: () => void
  busy: boolean
}) {
  const m = day.manifest
  const state = queued
    ? { label: "Hämtar…", cls: "bg-muted text-muted-foreground" }
    : m && !m.partial
      ? { label: "Klar", cls: "bg-primary-soft text-primary" }
      : m
        ? { label: "Delvis", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" }
        : day.fetchable
          ? { label: "Saknas", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" }
          : { label: "Finns inte", cls: "bg-muted text-muted-foreground" }

  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {dayLabel(day.date)}
          {day.date === today && <span className="font-normal text-muted-foreground"> · idag</span>}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {m
            ? `${m.announcements.toLocaleString("sv-SE")} rader · ${m.stations} stationer · ${(m.bytes / 1e6).toFixed(1)} MB`
            : day.changeFiles > 0
              ? `${day.changeFiles} ändringsfiler, inte samlad än`
              : "Ingen data"}
        </p>
      </div>
      <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", state.cls)}>{state.label}</span>
      {day.downloadUrl && (
        <a
          href={day.downloadUrl}
          aria-label={`Ladda ner ${day.date}`}
          className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <Download className="size-4" />
        </a>
      )}
      {day.fetchable && !queued && (
        <button
          onClick={onFetch}
          disabled={busy}
          className="rounded-lg px-2 py-1 text-sm font-semibold text-primary hover:bg-muted disabled:opacity-50"
        >
          {m ? "Hämta igen" : "Hämta"}
        </button>
      )}
    </li>
  )
}

function Explorer({ status }: { status: ArchiveStatus }) {
  const settled = status.days.filter((d) => d.manifest)
  const [date, setDate] = useState(settled[0]?.date ?? "")
  const [from, setFrom] = useState("Uppsala C")
  const [to, setTo] = useState("Stockholm C")
  const [params, setParams] = useState<{ date: string; from: string; to: string } | null>(null)
  const [onlyLate, setOnlyLate] = useState(false)

  const runs = useQuery({
    queryKey: ["admin", "archive", "runs", params],
    queryFn: () =>
      request<RunsResult>(
        `/admin/archive/runs?${new URLSearchParams(params as Record<string, string>).toString()}`
      ),
    enabled: params !== null,
    retry: false,
  })

  const shown = useMemo(
    () => (runs.data?.runs ?? []).filter((r) => !onlyLate || r.cancelled || (r.delayMinutes ?? 0) > 5),
    [runs.data, onlyLate]
  )

  if (settled.length === 0) {
    return (
      <section className="rounded-2xl bg-card p-4">
        <h2 className="text-base font-bold">Utforska</h2>
        <p className="mt-1 text-sm text-muted-foreground">Hämta en dag först, så kan du titta på en sträcka här.</p>
      </section>
    )
  }

  return (
    <section className="rounded-2xl bg-card p-4">
      <h2 className="text-base font-bold">Utforska en sträcka</h2>
      <datalist id="archive-stations">
        {status.stations.map((s) => (
          <option key={s.signature} value={s.name}>
            {s.signature}
          </option>
        ))}
      </datalist>
      <form
        className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault()
          setParams({ date, from, to })
        }}
      >
        <select
          id="archive-date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-11 rounded-lg border border-input bg-background px-3 text-base"
        >
          {settled.map((d) => (
            <option key={d.date} value={d.date}>
              {dayLabel(d.date)}
              {d.manifest?.partial ? " (delvis)" : ""}
            </option>
          ))}
        </select>
        <input
          id="archive-from"
          list="archive-stations"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          placeholder="Från"
          className="h-11 rounded-lg border border-input bg-background px-3 text-base"
        />
        <input
          id="archive-to"
          list="archive-stations"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder="Till"
          className="h-11 rounded-lg border border-input bg-background px-3 text-base"
        />
        <button className="h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground">Visa</button>
      </form>

      {runs.isFetching && (
        <div className="flex justify-center py-8">
          <TrainLoader size="sm" />
        </div>
      )}
      {runs.error && <p className="mt-3 text-sm text-destructive">{(runs.error as Error).message}</p>}

      {runs.data && !runs.isFetching && (
        <div className="mt-4">
          <Summary summary={runs.data.summary} />
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyLate} onChange={(e) => setOnlyLate(e.target.checked)} />
            Bara sena och inställda
          </label>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Avg</th>
                  <th className="py-2 pr-3 font-medium">Tåg</th>
                  <th className="py-2 pr-3 font-medium">Ank plan</th>
                  <th className="py-2 pr-3 font-medium">Ank faktisk</th>
                  <th className="py-2 pr-3 font-medium">Min</th>
                  <th className="py-2 font-medium">Info</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((r) => (
                  <tr key={`${r.train}-${r.departurePlanned}`} className="align-top">
                    <td className="py-2 pr-3 font-semibold tabular-nums">
                      {time(r.departurePlanned)}
                      {r.departureActual && (
                        <span className="block text-xs font-normal text-muted-foreground">{time(r.departureActual)}</span>
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      {r.train}
                      <span className="block text-xs text-muted-foreground">{r.product ?? r.owner}</span>
                    </td>
                    <td className="py-2 pr-3 tabular-nums">{time(r.arrivalPlanned)}</td>
                    <td className="py-2 pr-3 tabular-nums">
                      {r.cancelled ? "–" : time(r.arrivalActual ?? r.arrivalEstimated)}
                      {!r.final && !r.cancelled && <span className="block text-xs text-muted-foreground">prognos</span>}
                    </td>
                    <td
                      className={cn(
                        "py-2 pr-3 font-semibold tabular-nums",
                        (r.cancelled || (r.delayMinutes ?? 0) >= 20) && "text-destructive",
                        !r.cancelled && (r.delayMinutes ?? 0) > 5 && (r.delayMinutes ?? 0) < 20 && "text-amber-600"
                      )}
                    >
                      {r.cancelled ? "Inställt" : r.delayMinutes === null ? "?" : r.delayMinutes > 0 ? `+${r.delayMinutes}` : r.delayMinutes}
                    </td>
                    <td className="py-2 text-xs text-muted-foreground">{r.deviations.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

function Summary({ summary }: { summary: RunsResult["summary"] }) {
  const parts = [
    { label: "I tid (≤5)", n: summary.onTime, cls: "bg-primary/40" },
    { label: "6–19 min", n: summary.minor, cls: "bg-amber-500" },
    { label: "20+ min", n: summary.late, cls: "bg-destructive" },
    { label: "Inställt", n: summary.cancelled, cls: "bg-destructive/60" },
    { label: "Okänt", n: summary.unknown, cls: "bg-muted-foreground/30" },
  ]
  const paid = summary.late + summary.cancelled
  return (
    <div>
      <p className="text-lg font-bold">
        {summary.runs} tåg, {paid} gav ersättning
        {paid > 0 && ` (1 av ${Math.round(summary.runs / paid)})`}
      </p>
      {summary.medianLateMinutes !== null && (
        <p className="text-sm text-muted-foreground">Typiskt {summary.medianLateMinutes} min när de var 20+ sena</p>
      )}
      <div className="mt-2 flex h-3 overflow-hidden rounded">
        {parts.map((p) =>
          p.n > 0 ? <div key={p.label} className={p.cls} style={{ width: `${(p.n / summary.runs) * 100}%` }} /> : null
        )}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {parts.map((p) => (
          <span key={p.label} className="tabular-nums">
            {p.label}: {p.n}
          </span>
        ))}
      </div>
    </div>
  )
}
