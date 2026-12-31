import { useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { InfoPage, Section } from "@/components/InfoPage"
import { Loading } from "@/components/Message"
import { SEO } from "@/components/SEO"
import { Btn, Field, Heading, Late, Row, Select, SwitchRow, Text, TextLink } from "@/ds/day"
import { num } from "@/features/days/trains"
import { request } from "@/lib/api-client"
import { AdminFailed } from "./AdminPage"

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

  if (status.error) return <AdminFailed error={status.error} retry={() => void status.refetch()} />
  if (!status.data) return <Loading />

  const data = status.data
  // Days that can never be fetched again and have nothing stored are folded into one line.
  const visibleDays = data.days.filter((d) => d.manifest || d.fetchable || d.changeFiles > 0)
  const lost = data.days.length - visibleDays.length
  const missing = data.days.filter((d) => d.fetchable && (!d.manifest || d.manifest.partial) && d.date !== data.today)

  return (
    <>
      <SEO title="Tågdata" noindex />
      <InfoPage
        name="admin-data"
        up={{ label: "Admin", to: "/admin" }}
        title="Tågdata"
        lead={`Alla tåg i Sverige från Trafikverket. De sparar bara cirka 3 dagar, så det vi inte har hämtat före ${dayLabel(data.oldestFetchable).toLowerCase()} går inte att få tillbaka.`}
        aside={
          <div className="mt-8 grid gap-2.5" style={{ maxWidth: 390 }}>
            <Health changes={data.changes} />
            {missing.length > 0 && (
              <Btn busy={backfill.isPending} onClick={() => backfill.mutate(missing.map((d) => d.date))}>
                Hämta {missing.length === 1 ? "1 dag som saknas" : `${missing.length} dagar som saknas`}
              </Btn>
            )}
            {backfill.error && <p role="alert">{backfill.error.message}</p>}
          </div>
        }
        after={
          <Section title="Titta på en sträcka">
            <Explorer status={data} />
          </Section>
        }
      >
        {visibleDays.map((day) => (
          <DayRow key={day.date} day={day} today={data.today} queued={queued.has(day.date)} busy={backfill.isPending} onFetch={() => backfill.mutate([day.date])} />
        ))}
        <Text small className="mt-4">
          {lost > 0 && `${lost === 1 ? "1 äldre dag" : `${lost} äldre dagar`} saknar data, från innan insamlingen startade. `}
          Gårdagen hämtas av sig själv 04:30 varje morgon. En nedladdad dag öppnas i DuckDB med <code>select * from read_json_auto('announcements.jsonl.gz')</code>
        </Text>
      </InfoPage>
    </>
  )
}

function Health({ changes }: { changes: ArchiveStatus["changes"] }) {
  const ago = minutesAgo(changes.lastPollAt)
  const failing = changes.lastErrorAt && (!changes.lastPollAt || changes.lastErrorAt > changes.lastPollAt)
  const well = ago !== null && ago <= 15 && !failing
  const text = ago === null ? "Insamlingen har inte startat" : well ? "Spelar in" : "Insamlingen verkar ha stannat"
  return (
    <div>
      <Heading>{well ? text : <Late minutes={60}>{text}</Late>}</Heading>
      <Text small className="mt-1">
        {ago !== null && `Hämtade senast för ${ago} min sedan, ${changes.lastCount ?? 0} ändringar. `}
        {failing && `Fel: ${changes.lastError}`}
      </Text>
    </div>
  )
}

function DayRow({ day, today, queued, onFetch, busy }: { day: ArchiveDay; today: string; queued: boolean; onFetch: () => void; busy: boolean }) {
  const m = day.manifest
  const state = queued ? "Hämtar" : m?.partial ? "Delvis hämtad" : m ? null : day.fetchable ? "Saknas" : "Finns inte"
  const facts = m
    ? `${num(m.announcements)} rader, ${m.stations} stationer, ${(m.bytes / 1e6).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} MB`
    : day.changeFiles > 0
      ? `${day.changeFiles} ändringsfiler, inte samlad än`
      : "Ingen data"
  return (
    <Row
      title={day.date === today ? `${dayLabel(day.date)}, idag` : dayLabel(day.date)}
      note={
        <>
          {state && <b className="t-strong">{state}. </b>}
          {facts}
        </>
      }
      end={
        <span className="flex gap-4">
          {day.downloadUrl && (
            <a className="t-link" href={day.downloadUrl} aria-label={`Ladda ner ${day.date}`}>
              Ladda ner
            </a>
          )}
          {day.fetchable && !queued && !busy && <TextLink onClick={onFetch}>{m ? "Hämta igen" : "Hämta"}</TextLink>}
        </span>
      }
    />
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
    queryFn: () => request<RunsResult>(`/admin/archive/runs?${new URLSearchParams(params!)}`),
    enabled: params !== null,
    retry: false,
  })
  if (!settled.length) return <Text>Hämta en dag först, så kan du titta på en sträcka här.</Text>

  const shown = (runs.data?.runs ?? []).filter((r) => !onlyLate || r.cancelled || (r.delayMinutes ?? 0) > 5)
  return (
    <>
      <datalist id="archive-stations">
        {status.stations.map((s) => (
          <option key={s.signature} value={s.name}>
            {s.signature}
          </option>
        ))}
      </datalist>
      <form
        className="grid items-end gap-3 sm:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault()
          setParams({ date, from, to })
        }}
      >
        <div className="t-field">
          <span>Dag</span>
          <Select field label="Dag" value={date} onChange={setDate} options={settled.map((d) => ({ value: d.date, label: `${dayLabel(d.date)}${d.manifest?.partial ? ", delvis" : ""}` }))} />
        </div>
        <Field label="Från" list="archive-stations" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Field label="Till" list="archive-stations" value={to} onChange={(e) => setTo(e.target.value)} />
        <Btn busy={runs.isFetching}>{runs.isFetching ? "Hämtar" : "Visa tågen"}</Btn>
      </form>
      {runs.error && (
        <p className="mt-4" role="alert">
          {runs.error.message}
        </p>
      )}
      {runs.data && !runs.isFetching && (
        <div className="mt-10">
          <Summary summary={runs.data.summary} />
          <SwitchRow title="Bara sena och inställda" on={onlyLate} onChange={() => setOnlyLate(!onlyLate)} />
          <div className="overflow-x-auto">
            <table className="t-table">
              <thead>
                <tr>
                  {["Avgick", "Tåg", "Skulle fram", "Kom fram", "Sent", "Orsak"].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={`${r.train}-${r.departurePlanned}`}>
                    <td>
                      <b>{time(r.departurePlanned)}</b>
                      {r.departureActual && <small>{time(r.departureActual)}</small>}
                    </td>
                    <td>
                      {r.train}
                      <small>{r.product ?? r.owner}</small>
                    </td>
                    <td>{time(r.arrivalPlanned)}</td>
                    <td>
                      {r.cancelled ? "–" : time(r.arrivalActual ?? r.arrivalEstimated)}
                      {!r.final && !r.cancelled && <small>prognos</small>}
                    </td>
                    <td>{r.cancelled ? <Late minutes={60}>Inställt</Late> : r.delayMinutes === null ? "?" : r.delayMinutes >= 20 ? <Late minutes={r.delayMinutes}>{r.delayMinutes} min</Late> : `${r.delayMinutes} min`}</td>
                    <td>
                      <small>{r.deviations.join(", ")}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}

function Summary({ summary: s }: { summary: RunsResult["summary"] }) {
  const paid = s.late + s.cancelled
  return (
    <div className="mb-4">
      <Heading>
        {paid} av {s.runs} tåg gav pengar tillbaka
      </Heading>
      <Text className="mt-1">
        {s.late} var minst 20 min sena{s.medianLateMinutes !== null && `, typiskt ${s.medianLateMinutes} min`}. {s.cancelled} inställda, {s.minor} mellan 6 och 19 min sena, {s.onTime} i tid
        {s.unknown > 0 && `, ${s.unknown} okända`}.
      </Text>
    </div>
  )
}
