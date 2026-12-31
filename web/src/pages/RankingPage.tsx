import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router"
import { InfoPage } from "@/components/InfoPage"
import { SEO } from "@/components/SEO"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { popularRoutes, routePath, short } from "@/data/popular-routes"
import { Late, Text } from "@/ds/day"
import { cardPrice, monthly, num } from "@/features/days/trains"
import { api } from "@/lib/api"

/** Which lines are late most often, right now. It is also the list of every line's page. */
export function RankingPage() {
  const { data, isPending } = useQuery({ queryKey: ["route-ranking"], queryFn: api.getRouteRanking, staleTime: 60 * 60_000, retry: 1 })
  const known = new Map(data?.routes.map((r, i) => [`${r.from}|${r.to}`, { ...r, place: i }]))
  const rows = popularRoutes
    .map((r) => ({ ...r, stats: known.get(`${r.from}|${r.to}`) }))
    .sort((x, y) => (x.stats?.place ?? 99) - (y.stats?.place ?? 99))
  const top = rows[0].stats
  const worst = top ? top.paying / top.runs : 0
  return (
    <>
      <SEO
        title="Sträckorna där tåget oftast är sent"
        description={`${popularRoutes.length} pendlarsträckor i Mälardalen, sorterade efter hur ofta tågen var minst 20 minuter sena eller inställda de senaste 30 dagarna. Se vad din sträcka ger tillbaka på Movingo.`}
        canonical="/stracka"
      />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: "Sträckor", url: "/stracka" },
        ]}
      />
      <InfoPage
        name="strackor"
        title={worst ? <><span className="whitespace-nowrap">{short(rows[0].from)}–{short(rows[0].to)}</span> strular mest</> : "Vilken sträcka åker du?"}
        lead={worst ? `${popularRoutes.length} pendlarsträckor de senaste 30 dagarna. Välj din och se vad som finns att hämta.` : "Välj din och se vad som finns att hämta."}
      >
        {rows.map((r) => (
          <Link key={routePath(r)} className="t-rank" to={routePath(r)}>
            <b>
              {short(r.from)}–{short(r.to)}
            </b>
            {r.stats && r.stats.paying > 0 && (
              <>
                <Late minutes={40}>1 av {Math.round(r.stats.runs / r.stats.paying)} tåg</Late>
                <div className="t-meter" aria-hidden="true">
                  <i style={{ width: `${(r.stats.paying / r.stats.runs / worst) * 100}%` }} />
                </div>
                <small>En daglig pendlare får runt {num(monthly(r.stats.perTrip, cardPrice(short(r.from), short(r.to))))} kr i månaden</small>
              </>
            )}
            {isPending && <i className="t-wait" style={{ gridColumn: "1 / -1", height: 28 }} />}
          </Link>
        ))}
        {worst > 0 && (
          <Text small className="mt-4">
            Tåg som var minst 20 minuter sena eller inställda, åt båda hållen, enligt Trafikverket. Ett inställt tåg räknas efter när nästa kom fram.
          </Text>
        )}
      </InfoPage>
    </>
  )
}
