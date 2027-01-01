import { Logo } from "@/components/Logo"
import { TIERS } from "@/data/compensation"
import { Late } from "@/ds/day"
import { num } from "@/features/days/trains"
import { payouts, type PosterTrain, type PosterVersion } from "@/lib/poster"
import { QrCode } from "./QrCode"

export interface PosterProps {
  version: PosterVersion
  /** Where the poster hangs, and where its trains go. */
  from: string
  to: string
  url: string
  train?: PosterTrain
  /** Trains to `to` that gave money back in the last 30 days. */
  late?: number
  /** What a 30-day card costs on the route. Without it the poster speaks in shares, not kronor. */
  price?: number
}

/** An A4 to print and put up. Always light, since it is paper. It prints on A3 too. */
export function Poster(props: PosterProps) {
  if (props.version === "c") return <AskPoster {...props} />
  // Without a train to name, the money leads.
  return props.version === "a" && props.train ? <TrainPoster {...props} train={props.train} /> : <MoneyPoster {...props} />
}

/** Two lines of heading have to fit. */
const long = (to: string) => to.length > 11 || undefined

/** Fewer late trains than this argue against us. */
const MANY = 5

/** A: the train everyone on the platform knows. */
function TrainPoster({ from, to, url, train, late = 0, price }: PosterProps & { train: PosterTrain }) {
  const others = late - train.late
  const tiers = price ? payouts(price).map((p) => ({ minutes: p.minutes, back: `${p.kr} kr` })) : TIERS.map((t) => ({ minutes: Number.parseInt(t.minutes), back: `${t.percent} %` }))
  return (
    <article className="t-poster" data-theme="light" data-version="a">
      <div className="t-poster-logo"><Logo size="large" /></div>
      <p className="t-poster-time"><s>{train.time}</s></p>
      <h1 data-long={long(to)} style={{ marginTop: 42 }}>
        till {to}.
        <br />
        Sent igen?
      </h1>
      {others >= MANY && (
        <p className="t-poster-more" style={{ marginTop: 22 }}>
          Och <Late minutes={60}>{others} tåg till</Late> de senaste 30 dagarna.
        </p>
      )}
      <div className="t-poster-tiers">
        {tiers.map((t) => (
          <div key={t.minutes}>
            <Late minutes={t.minutes}>{t.minutes} min sent</Late>
            <b>{t.back}</b>
          </div>
        ))}
      </div>
      <Foot from={from} to={to} url={url} price={price} />
    </article>
  )
}

/** B: the money, read from across the platform. */
function MoneyPoster({ from, to, url, late = 0, price }: PosterProps) {
  const [half, , full] = price ? payouts(price) : []
  return (
    <article className="t-poster" data-theme="light" data-version="b">
      <div className="t-poster-logo"><Logo size="large" /></div>
      <h1 data-long={long(to)}>Sent till {to}?</h1>
      {full && half ? (
        <>
          <p className="t-poster-money">{full.kr}<span>kr</span></p>
          <p className="t-poster-more">
            tillbaka när du kom fram en timme sent.
            <br />
            {half.kr} kr redan vid 20 minuter.
          </p>
        </>
      ) : (
        <>
          <p className="t-poster-money" data-words>Halva resan tillbaka</p>
          <p className="t-poster-more">redan vid 20 minuter. Hela vid en timme.</p>
        </>
      )}
      {late >= MANY && (
        <p className="t-poster-more" style={{ marginTop: 28 }}>
          <b>{late} tåg</b> var så sena de senaste 30 dagarna.
        </p>
      )}
      <Foot from={from} to={to} url={url} price={price} />
    </article>
  )
}

/**
 * C: did you take this train? The code is the app's button. The time is one people know, not one that was
 * late, and the money is what any late trip gives. So it stays true for as long as it hangs.
 */
function AskPoster({ from, to, url, train, price }: PosterProps) {
  const least = price ? payouts(price)[0].kr : undefined
  return (
    <article className="t-poster" data-theme="light" data-version="c">
      <div className="t-poster-logo"><Logo size="large" /></div>
      <h1>Tog du<br />{train ? `${train.time}?` : "tåget?"}</h1>
      <p className="t-poster-ask">
        till {to}
        <br />
        <span>Var det sent får du pengar tillbaka.</span>
      </p>
      <div className="t-poster-button">
        <div>
          Hämta minst
          <strong>{least ?? 50}<span>{least ? "kr" : "%"}</span></strong>
          {least ? "per sen resa" : "av resans pris"}
          <p>Gratis med Movingo.<br />tagstrul.se</p>
        </div>
        <QrCode value={url} size={336} label={`QR-kod till sträckan ${from}–${to} på tagstrul.se`} />
      </div>
      <small>
        Gäller när du kom fram minst 20 minuter sent.{" "}
        {price && `Ungefär, räknat på ett 30-dagarskort mellan ${from} och ${to} för ${num(price)} kr. `}
        Tågstrul är en fristående tjänst.
      </small>
    </article>
  )
}

function Foot({ from, to, url, price }: Pick<PosterProps, "from" | "to" | "url" | "price">) {
  return (
    <footer>
      <QrCode value={url} size={208} label={`QR-kod till sträckan ${from}–${to} på tagstrul.se`} />
      <div>
        <b>Hämta dina pengar</b>
        Gratis för dig med Movingo.
        <br />
        tagstrul.se
        <small>
          {price
            ? `Ungefär per resa, räknat på ett 30-dagarskort mellan ${from} och ${to} för ${num(price)} kr.`
            : "Andel av vad en resa kostar med ditt kort: 50\u00a0% vid 20 min, 75\u00a0% vid 40 och 100\u00a0% vid 60."}{" "}
          Tågdata från Trafikverket.
        </small>
      </div>
    </footer>
  )
}
