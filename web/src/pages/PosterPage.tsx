import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { useSearchParams } from "react-router"
import { SEO } from "@/components/SEO"
import { Btn, Field, RoutePicker, Segments, Select, TextLink, Title } from "@/ds/day"
import { createCalendar } from "@/features/days/calendar"
import { createLiveTrains } from "@/features/days/live-trains"
import { COMMON_STATIONS, fullName, STATIONS, type TrainSource } from "@/features/days/trains"
import { Poster } from "@/features/poster/Poster"
import { knownPrice, nextRound, posterTrains, type PosterVersion } from "@/lib/poster"
import { posterUrl } from "@/lib/poster-url"

const ROUND = /^\d{4}-(0[1-9]|1[0-2])$/
const DAYS = 30

/**
 * Pick a route, get a poster: a train people know, what a late trip gives, and a QR code tagged with where it
 * hangs. Every choice is in the address, so a poster can be saved as a link and printed again.
 */
export function PosterPage({ source: given }: { /** Storybook's trains. */ source?: TrainSource }) {
  const [params, setParams] = useSearchParams()
  const set = (changes: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(changes)) {
          if (v) next.set(k, v)
          else next.delete(k)
        }
        return next
      },
      { replace: true }
    )

  const station = (key: string, or: string) => {
    const v = params.get(key)
    return v && STATIONS.includes(v) ? v : or
  }
  const a = station("fran", "Uppsala")
  const b = station("till", a === "Stockholm" ? "Uppsala" : "Stockholm")
  // It hangs where people wait: in the morning at one end, in the afternoon at the other.
  const atEnd = params.get("vid") === "till"
  const [from, to] = atEnd ? [b, a] : [a, b]

  const [{ source, cal }] = useState(() => {
    const now = given?.now ?? new Date()
    const cal = createCalendar(now)
    return { cal, source: given ?? createLiveTrains(cal, now, new Map()) }
  })
  const { live } = source
  const version = useSyncExternalStore(live?.subscribe ?? (() => () => {}), live?.version ?? (() => 0))
  useEffect(() => live?.load([{ a, b }]), [live, a, b])
  const period = Array.from({ length: DAYS }, (_, i) => cal.today - DAYS + i)
  const loading = period.some((d) => live?.loading({ a, b }, d))
  const failed = period.some((d) => live?.failed({ a, b }, d))
  const facts = useMemo(
    () => posterTrains(source.trains(a, b).slice(cal.today - DAYS, cal.today), to, atEnd ? "evening" : "morning", cal),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the source changes in place, and version says when
    [source, cal, a, b, to, atEnd, version]
  )
  const variant = params.get("variant")
  const design: PosterVersion = variant === "a" || variant === "b" ? variant : "c"
  const suggested = design === "c" ? facts.usual : facts.suggested
  const train = facts.departures.find((d) => d.time === params.get("tid")) ?? suggested
  const month = params.get("omgang")
  const round = month && ROUND.test(month) ? month : nextRound(new Date())
  const typed = params.get("pris")
  const price = typed ? Number(typed) : knownPrice(a, b)
  const url = posterUrl({ from: fullName(from), to: fullName(to), round, version: design, station: fullName(from) })

  return (
    <main className="t-poster-page">
      <SEO title="Gör en affisch" description="Välj en sträcka och få en affisch att skriva ut, med ett tåg som pendlarna känner igen och en egen QR-kod." canonical="/poster" />
      <div className="t-poster-form">
        <Title size="md">Gör en affisch</Title>
        <RoutePicker a={a} b={b} stations={STATIONS} common={COMMON_STATIONS} onChange={(r) => set({ fran: r.a, till: r.b, tid: null, pris: null })} />
        <Group label="Den hänger i">
          <Segments options={[{ value: "fran", label: a }, { value: "till", label: b }]} value={atEnd ? "till" : "fran"} onChange={(v) => set({ vid: v, tid: null })} />
        </Group>
        <Group label="Den börjar med">
          <Segments options={[{ value: "c", label: "Frågan" }, { value: "a", label: "Tåget" }, { value: "b", label: "Pengarna" }]} value={design} onChange={(v) => set({ variant: v })} />
        </Group>
        {design !== "b" && train && (
          <Group label="Tåget">
            <Select
              field
              label="Tåget"
              value={train.time}
              options={facts.departures.map((d) => ({ value: d.time, label: `${d.time}, sent ${d.late} av ${d.runs}${d === suggested ? " (förslag)" : ""}` }))}
              onChange={(v) => set({ tid: v === suggested?.time ? null : v })}
            />
          </Group>
        )}
        <Field label="Pris på 30-dagarskortet" inputMode="numeric" placeholder="Visar andelar utan pris" value={typed ?? price ?? ""} onChange={(e) => set({ pris: e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 5) })} />
        <Field label="Månad den sätts upp" type="month" value={round} onChange={(e) => set({ omgang: e.target.value })} />
        <Btn busy={loading} onClick={() => window.print()}>
          Skriv ut eller spara PDF
        </Btn>
        <small>QR-koden leder till {url.replace("https://", "")}</small>
      </div>

      <div className="t-poster-view">
        {failed && !loading && (
          <p className="t-poster-note">
            Alla tåg kom inte fram, så siffrorna kan vara för låga. <TextLink onClick={() => live?.retry()}>Försök igen</TextLink>
          </p>
        )}
        {loading ? (
          <div className="t-poster" data-theme="light" aria-busy="true" aria-label="Hämtar tågen" />
        ) : (
          <Poster version={design} from={from} to={to} url={url} train={train} late={facts.late} price={price} />
        )}
      </div>
    </main>
  )
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="t-field" role="group" aria-label={label}>
      <span>{label}</span>
      {children}
    </div>
  )
}
