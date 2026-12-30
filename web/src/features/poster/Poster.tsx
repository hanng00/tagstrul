import type { ReactNode } from "react"
import { Logo } from "@/components/Logo"
import type { DepartureStat, PairStats } from "@/types"
import { isNotable, payouts, shortStation, type PosterVersion } from "@/lib/poster"
import { QrCode } from "./QrCode"
import { WagonTally } from "./WagonTally"

export interface PosterProps {
  version: PosterVersion
  /** Where the trains on the poster go. */
  toward: string
  url: string
  stats?: PairStats
  departure?: DepartureStat
  /** Price of a 30-day card on the route. Without it the poster speaks in shares, not kr. */
  cardPrice?: number
}

const kr = (n: number) => `${n.toLocaleString("sv-SE")} kr`
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }).replace(".", "")

/** A4 at 96 dpi. Prints on A3 at 141 %. */
export function Poster(props: PosterProps) {
  // Without a departure there is no train to lead with, so the money leads.
  return props.version === "a" && props.departure ? <TrainPoster {...props} departure={props.departure} /> : <MoneyPoster {...props} />
}

function Sheet({ className, children }: { className: string; children: ReactNode }) {
  return (
    <article className={`flex h-[1123px] w-[794px] shrink-0 flex-col overflow-hidden text-foreground ${className}`} lang="sv">
      {children}
    </article>
  )
}

/** How the route as a whole has run: true for every route, also when no single train stands out. */
function routeRecord(stats: PairStats | undefined) {
  if (!stats?.enoughData) return null
  const paying = stats.total.late + stats.total.cancelled
  if (!paying) return null
  return `1 av ${Math.round(stats.total.runs / paying)} tåg mellan ${stats.stations.map(shortStation).join(" och ")} var minst 20 min sent eller inställt`
}

const period = (stats: PairStats) => (stats.since && stats.until ? `${day(stats.since)} – ${day(stats.until)}`.replace(/ /g, "\u00a0") : `senaste ${stats.days} dagarna`)

function FinePrint({ stats, cardPrice, className }: { stats?: PairStats; cardPrice?: number; className: string }) {
  return (
    <p className={`text-[12.5px] leading-[1.45] ${className}`}>
      {cardPrice
        ? `Ungefärliga belopp per resa med Movingo 30 dagar för ${kr(cardPrice)}. 50 % av resans pris från 20 min, 75 % från 40, 100 % från 60. `
        : "Del av resans pris med Movingo: 50 % från 20 min, 75 % från 40, 100 % från 60. "}
      {stats && `Tågdata från Trafikverket, ${period(stats)}. `}
      Tågstrul fyller i kravet, du skickar det.
    </p>
  )
}

function Scan({ url, size, children }: { url: string; size: number; children: ReactNode }) {
  return (
    <div className="shrink-0 rounded-2xl bg-white p-2 pb-3 text-center text-foreground" style={{ width: size + 16 }}>
      <QrCode value={url} size={size} label="QR-kod till sträckan på tagstrul.se" />
      <p className="text-[21px] leading-tight font-extrabold tracking-[-0.01em]">{children}</p>
      <p className="text-[16px] leading-snug">Gratis på tagstrul.se</p>
    </div>
  )
}

/** A: one train everyone on the platform knows, and its record. */
function TrainPoster({ toward, url, stats, departure, cardPrice }: PosterProps & { departure: DepartureStat }) {
  const place = shortStation(toward)
  const record = routeRecord(stats)
  const steps = cardPrice ? payouts(cardPrice).map((p) => ({ ...p, back: kr(p.kr) })) : [
    { minutes: 20, back: "Halva" },
    { minutes: 40, back: "75 %" },
    { minutes: 60, back: "Hela" },
  ]
  return (
    <Sheet className="bg-background">
      <div className="flex flex-1 flex-col px-12 pt-10">
        <div className="-ml-1.5"><Logo size="large" /></div>
        <p className="mt-5 -ml-3 text-[284px] leading-[0.82] font-extrabold tracking-[-0.04em] tabular-nums">{departure.time}</p>
        <h1 className="mt-9 leading-[1.02] font-extrabold tracking-[-0.03em]" style={{ fontSize: place.length > 11 ? 66 : 82 }}>
          till {place}.
          <br />
          Sent igen?
        </h1>
        <div className="mt-auto pb-9">
          {isNotable(departure) ? (
            <>
              <WagonTally runs={departure.runs} late={departure.paying} />
              <p className="mt-4 text-[27px] leading-snug font-bold tracking-[-0.01em]">
                {departure.paying} av {departure.runs} gånger minst 20 min sent eller inställt.
              </p>
            </>
          ) : (
            record && <p className="text-[40px] leading-[1.12] font-bold tracking-[-0.02em] text-balance">{record}.</p>
          )}
        </div>
      </div>
      <div className="flex items-stretch gap-9 bg-primary px-12 py-9 text-white">
        <div className="flex flex-1 flex-col">
          <p className="text-[38px] leading-[1.08] font-extrabold tracking-[-0.02em]">Med Movingo har du pengar att hämta.</p>
          <dl className="mt-6 grid grid-cols-3 gap-3">
            {steps.map((s) => (
              <div key={s.minutes} className="flex flex-col border-t-[3px] border-white/40 pt-2.5">
                <dt className="text-[17px]">{s.minutes} min sent</dt>
                <dd className="text-[36px] leading-tight font-extrabold tracking-[-0.02em] whitespace-nowrap">{s.back}</dd>
              </div>
            ))}
          </dl>
          <FinePrint stats={stats} cardPrice={cardPrice} className="mt-auto pt-4 text-white/80" />
        </div>
        <Scan url={url} size={212}>Kolla ditt tåg</Scan>
      </div>
    </Sheet>
  )
}

/** B: the money, readable from across the platform. */
function MoneyPoster({ toward, url, stats, cardPrice }: PosterProps) {
  const place = shortStation(toward)
  const record = routeRecord(stats)
  const [half, , full] = cardPrice ? payouts(cardPrice) : []
  return (
    <Sheet className="bg-primary text-white">
      <div className="flex flex-1 flex-col px-12 pt-10 pb-11">
        <div className="-ml-1.5 [&_*]:text-white"><Logo size="large" /></div>
        <h1 className="mt-14 leading-[1.02] font-extrabold tracking-[-0.03em]" style={{ fontSize: place.length > 11 ? 58 : 76 }}>
          Sent till {place}?
        </h1>
        {full && half ? (
          <>
            <p className="mt-10 -ml-3 text-[300px] leading-[0.8] font-extrabold tracking-[-0.055em] whitespace-nowrap tabular-nums">
              {full.kr}<span className="ml-5 text-[130px] tracking-[-0.03em]">kr</span>
            </p>
            <p className="mt-12 text-[44px] leading-[1.12] font-bold tracking-[-0.02em]">
              tillbaka om du kom fram en timme sent. {half.kr} kr redan vid 20 minuter.
            </p>
          </>
        ) : (
          <>
            <p className="mt-10 -ml-1 text-[146px] leading-[0.88] font-extrabold tracking-[-0.05em]">Halva resan tillbaka</p>
            <p className="mt-10 text-[44px] leading-[1.12] font-bold tracking-[-0.02em]">redan vid 20 minuter. Hela om du kom fram en timme sent.</p>
          </>
        )}
        <div className="mt-auto flex items-end gap-9">
          <div className="flex-1">
            <p className="text-[27px] leading-snug font-semibold">Gäller dig som pendlar med Movingo.{record && ` ${record}.`}</p>
            <FinePrint stats={stats} cardPrice={cardPrice} className="mt-5 text-white/80" />
          </div>
          <Scan url={url} size={232}>Kolla ditt tåg</Scan>
        </div>
      </div>
    </Sheet>
  )
}
