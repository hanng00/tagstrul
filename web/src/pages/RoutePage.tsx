import { useParams, useSearchParams } from "react-router"
import { SEO } from "@/components/SEO"
import { BreadcrumbSchema, FAQSchema } from "@/components/StructuredData"
import { compensationAnswer } from "@/data/compensation"
import { stationToSlug } from "@/data/popular-routes"
import { usePairStats } from "@/lib/queries"
import {
  DirectionIcon,
  EmptyState,
  ExpandRow,
  Hero,
  Leading,
  ListCard,
  ListRow,
  Loading,
  Note,
  Page,
  PrimaryButton,
  PublicFooter,
  PublicHeader,
  RouteWorth,
  Screen,
  Section,
  StatGrid,
  StatusBadge,
} from "@/ds"
import { useMemo } from "react"
import { StartPage } from "./StartPage"
import { LOGIN } from "@/lib/old-links"
import { useAuth } from "@/lib/queries"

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
 * One line's page, for search and for tips: how its trains have run, what a daily commuter
 * got back, the departures that are late most often, and a button to start watching it.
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

function RouteFacts() {
  const { route } = useParams<{ route: string }>()
  const { isAuthenticated } = useAuth()
  const [fromSlug = "", toSlug = ""] = route?.split("-till-") ?? []
  const from = slugToStation(fromSlug)
  const to = slugToStation(toSlug)
  const { data: stats, isLoading, isError } = usePairStats(from, to)

  const title = `Förseningar ${from} → ${to}`
  const canonical = `/stracka/${stationToSlug(from)}-till-${stationToSlug(to)}`
  const q = new URLSearchParams({ fran: from, till: to })
  const header = <PublicHeader back={{ label: "Alla sträckor", to: "/stracka" }} action={isAuthenticated ? { label: "Dina dagar", to: "/" } : { label: "Logga in", to: LOGIN }} />

  if (isLoading) {
    return (
      <Page>
        <SEO title={title} canonical={canonical} />
        {header}
        <Loading />
      </Page>
    )
  }

  if (isError || !stats || !fromSlug || !toSlug) {
    return (
      <Page>
        <SEO title="Sträckan hittades inte" noindex />
        {header}
        <Screen>
          <Section title="Sträckan">
            <EmptyState title={`Vi hittar inga tåg ${from} → ${to}`} action={<PrimaryButton to="/stracka">Se alla sträckor</PrimaryButton>}>
              Vi har bara data för Mälartågens sträckor. Prova en av de vanliga sträckorna.
            </EmptyState>
          </Section>
        </Screen>
      </Page>
    )
  }

  const t = stats.total
  const worst = [
    ...stats.departures.out.map((d) => ({ ...d, dir: "out" as const, toStation: to })),
    ...stats.departures.back.map((d) => ({ ...d, dir: "back" as const, toStation: from })),
  ]
    .filter((d) => d.paying > 0)
    .sort((a, b) => b.paying / b.runs - a.paying / a.runs || b.paying - a.paying)
    .slice(0, 5)

  return (
    <Page>
      <SEO
        title={title}
        description={`Hur tågen mellan ${from} och ${to} har gått, och vad en pendlare med Movingo fått tillbaka. ${t.late + t.cancelled} av ${t.runs} tåg var 20+ min sena eller inställda senaste ${stats.days} dagarna.`}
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
      {header}
      <Hero
        eyebrow={`${from} → ${to}`}
        title="Förseningar och ersättning"
        lead={`Hur tågen gått senaste ${stats.days} dagarna, enligt Trafikverket. Med Movingo får du pengar tillbaka från 20 min försening.`}
      />
      <Screen>
        <Section title="Vad sträckan gett">
          <RouteWorth stats={stats} size="lg" />
        </Section>

        <Section title="Tågen">
          <StatGrid
            stats={[
              { value: t.late, label: "20+ min sena" },
              { value: t.cancelled, label: "inställda" },
              { value: t.medianLateMinutes ? `${t.medianLateMinutes} min` : "–", label: "typisk försening" },
            ]}
          />
          <Note>{t.runs} tåg åt båda hållen. {t.onTime} var i tid, {t.minor} 6–19 min sena.</Note>
        </Section>

        {worst.length > 0 && (
          <Section title="Oftast sena">
            <ListCard>
              {worst.map((d) => (
                <ListRow
                  key={`${d.dir}-${d.time}`}
                  leading={<Leading><DirectionIcon dir={d.dir} /></Leading>}
                  title={`${d.time} mot ${d.toStation}`}
                  subtitle={`${d.paying} av ${d.runs} gånger 20+ min sent eller inställt`}
                  trailing={<StatusBadge tone="danger">{Math.round((d.paying / d.runs) * 100)} %</StatusBadge>}
                />
              ))}
            </ListCard>
          </Section>
        )}

        <Section title={`Pendlar du ${from} – ${to}?`}>
          <PrimaryButton to={`/?${q}`}>Välj dagen du åkte</PrimaryButton>
          <Note>Tryck på ditt sena tåg, så fyller vi i kravet åt dig. Gratis.</Note>
        </Section>

        <Section title="Vanliga frågor">
          <ListCard>
            {routeFaqItems.map((f) => (
              <ExpandRow key={f.question} title={f.question}>
                {f.answer}
              </ExpandRow>
            ))}
          </ListCard>
        </Section>
      </Screen>
      <PublicFooter />
    </Page>
  )
}
