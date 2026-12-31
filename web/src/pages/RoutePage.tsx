import { useMemo } from "react"
import { useParams, useSearchParams } from "react-router"
import { SEO } from "@/components/SEO"
import { BreadcrumbSchema, FAQSchema } from "@/components/StructuredData"
import { compensationAnswer } from "@/data/compensation"
import { InfoPage, Section } from "@/components/InfoPage"
import { popularRoutes, routePath, short, stationToSlug } from "@/data/popular-routes"
import { Btn, Faq, Row, Text } from "@/ds/day"
import { usePairStats } from "@/lib/queries"
import type { PairStats } from "@/types"
import { StartPage } from "./StartPage"

const stationSlugMap: Record<string, string> = {
  "stockholm-c": "Stockholm C",
  "uppsala-c": "Uppsala C",
  "vasteras-c": "Västerås C",
  "eskilstuna-c": "Eskilstuna C",
  "orebro-c": "Örebro C",
  "arlanda-c": "Arlanda C",
  "sala": "Sala",
  "knivsta": "Knivsta",
  "marsta": "Märsta",
  "koping": "Köping",
  "hallsberg": "Hallsberg",
  "strangnas": "Strängnäs",
  "balsta": "Bålsta",
  "enkoping": "Enköping",
  "storvreta": "Storvreta",
  "tierp": "Tierp",
}

function slugToStation(slug: string): string {
  return stationSlugMap[slug] || slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}
const routeFaqItems = [
  {
    question: "Hur mycket ersättning får jag med Movingo?",
    answer: compensationAnswer,
  },
  {
    question: "Hur lång tid tar det att få pengarna?",
    answer:
      "Normalt 2–4 veckor från att du skickar in kravet. Tågstrul hjälper dig följa upp statusen.",
  },
  {
    question: "Behöver jag spara kvitto?",
    answer:
      "Nej, med Movingo-kort räcker kortnumret. Du behöver inget kvitto eller biljett.",
  },
  {
    question: "Är tjänsten gratis?",
    answer:
      "Ja, Tågstrul är helt gratis att använda. Du betalar aldrig något i förskott.",
  },
]
/**
 * One line's page, for search and for tips: what a daily commuter got back, a button to claim,
 * the departures that are late most often, and how all its trains have run.
 */
export function RoutePage() {
  const { route = "" } = useParams<{ route: string }>()
  const [search] = useSearchParams()
  const [a, b] = route.split("-till-").map(slugToStation)
  const link = useMemo(() => (a && b ? { a, b } : undefined), [a, b])
  // Someone who scanned a poster was just on that train, so they get the app for its route at once.
  if (link && search.get("utm_source") === "affisch") return <StartPage route={link} seo={<SEO title={`Förseningar ${a} → ${b}`} canonical={`/stracka/${route}`} />} />
  return <RouteFacts />
}

const num = (n: number) => n.toLocaleString("sv-SE")
const kr = (n: number) => `${num(n)} kr`
const strackor = { label: "Alla sträckor", to: "/stracka" }

function RouteFacts() {
  const { route } = useParams<{ route: string }>()
  const [fromSlug = "", toSlug = ""] = route?.split("-till-") ?? []
  const from = slugToStation(fromSlug)
  const to = slugToStation(toSlug)
  const { data: stats, isLoading, isError } = usePairStats(from, to)
  const [a, b] = [short(from), short(to)]

  if ((!isLoading && (isError || !stats)) || !fromSlug || !toSlug)
    return (
      <>
        <SEO title="Sträckan hittades inte" noindex />
        <InfoPage
          name="saknas"
          up={strackor}
          title={toSlug ? `Vi hittar inga tåg mellan ${a} och ${b}` : "Sträckan finns inte"}
          lead="Prova en av de vanliga sträckorna."
          full
          aside={
            <div className="mt-8" style={{ maxWidth: 390 }}>
              <Btn to="/stracka">Se alla sträckor</Btn>
            </div>
          }
        />
      </>
    )

  const title = `Förseningar ${from} → ${to}`
  const canonical = `/stracka/${stationToSlug(from)}-till-${stationToSlug(to)}`
  const others = popularRoutes.filter((r) => (r.from === from) !== (r.to === to) || r.to === from).filter((r) => routePath(r) !== canonical).slice(0, 4)
  const t = stats?.total
  return (
    <>
      <SEO
        title={title}
        description={t && stats && `Hur tågen mellan ${from} och ${to} har gått, och vad en pendlare med Movingo fått tillbaka. ${t.late + t.cancelled} av ${t.runs} tåg var 20+ min sena eller inställda senaste ${stats.days} dagarna.`}
        canonical={canonical}
      />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: "Sträckor", url: "/stracka" },
          { name: `${from} → ${to}`, url: canonical },
        ]}
      />
      <FAQSchema items={routeFaqItems} />
      <InfoPage
        name={canonical}
        up={strackor}
        title={`Sena tåg mellan ${a} och ${b}`}
        aside={
          <>
            {stats ? <Worth stats={stats} /> : <i className="t-wait mt-8" style={{ height: 116 }} role="status" aria-label="Kollar sträckan" />}
            <div className="mt-8" style={{ maxWidth: 390 }}>
              <Btn to={`/?${new URLSearchParams({ fran: from, till: to })}`}>Välj dagen du åkte</Btn>
              <Text small className="mt-3">
                Tryck på ditt sena tåg, så fyller vi i kravet åt dig. Gratis.
              </Text>
            </div>
          </>
        }
        after={
          <>
            <Section title="Vanliga frågor" split>
              {routeFaqItems.map((f) => (
                <Faq key={f.question} question={f.question}>
                  {f.answer}
                </Faq>
              ))}
            </Section>
            {others.length > 0 && (
              <Section title="Fler sträckor" split>
                {others.map((r) => (
                  <Row key={routePath(r)} to={routePath(r)} title={`${short(r.from)} och ${short(r.to)}`} />
                ))}
              </Section>
            )}
          </>
        }
      >
        {stats ? <Trains stats={stats} from={a} to={b} /> : <i className="t-wait" style={{ height: 360 }} />}
      </InfoPage>
    </>
  )
}

/** The money, and what it is counted on. */
function Worth({ stats }: { stats: PairStats }) {
  const { total, monthlyKr, reference, enoughData } = stats
  if (!enoughData) return <Text className="t-lead">Vi har följt {total.runs} tåg här hittills, för få för att säga vad sträckan brukar ge.</Text>
  if (!monthlyKr) return <Text className="t-lead">Få tåg har varit sena nog att ge pengar de senaste {stats.days} dagarna.</Text>
  return (
    <div className="mt-8">
      <p className="t-money">~{kr(monthlyKr)}</p>
      <p className="t-heading mt-2">tillbaka i månaden för en daglig pendlare</p>
      <Text small className="mt-2">
        Räknat på {reference.cardLabel} för {kr(reference.cardPrice)}.
      </Text>
    </div>
  )
}

/** The departures that are late most often, then every train in three numbers. */
function Trains({ stats, from, to }: { stats: PairStats; from: string; to: string }) {
  const { total: t, days } = stats
  const worst = [...stats.departures.out.map((d) => ({ ...d, to })), ...stats.departures.back.map((d) => ({ ...d, to: from }))]
    // A train that has only run a few times says nothing about how it usually goes.
    .filter((d) => d.paying > 0 && d.runs >= Math.min(10, days / 3))
    .sort((x, y) => y.paying / y.runs - x.paying / x.runs || y.paying - x.paying)
    .slice(0, 5)
  return (
    <>
      {worst.length > 0 && (
        <section className="mb-14">
          <h2 className="t-title" data-size="sm">
            Oftast sena
          </h2>
          <Text small className="mt-1 mb-2">
            Så ofta var de minst 20 minuter sena eller inställda.
          </Text>
          {worst.map((d) => (
            <div key={`${d.to}-${d.time}`} className="t-often">
              <b>{d.time}</b>
              <span>till {d.to}</span>
              <span className="t-late" data-weight="2">
                {d.paying} av {d.runs}
              </span>
              <div className="t-meter" aria-hidden="true">
                <i style={{ width: `${(d.paying / d.runs) * 100}%` }} />
              </div>
            </div>
          ))}
        </section>
      )}
      <section>
        <h2 className="t-title mb-4" data-size="sm">
          Senaste {days} dagarna
        </h2>
        <div className="t-facts">
          {[
            [t.late, "minst 20 min sena"],
            [t.cancelled, "inställda"],
            [t.medianLateMinutes ? `${t.medianLateMinutes} min` : "–", "typisk försening"],
          ].map(([value, label]) => (
            <div key={label}>
              <b>{value}</b>
              <Text small>{label}</Text>
            </div>
          ))}
        </div>
        <Text small className="mt-4">
          Av {num(t.runs)} tåg åt båda hållen, enligt Trafikverket. {num(t.onTime)} var i tid och {num(t.minor)} var 6 till 19 minuter sena.
        </Text>
      </section>
    </>
  )
}
