import { useRoutes } from "@/lib/queries"
import { groupCommutes } from "@/pages/routes/commutes"
import { BackHeader, Screen, Section, WeekTrains } from "../../ds"

/**
 * PROTOTYPE. Dina tåg, opened from "Visa mer" on Hem: the last week on each commute. Each
 * commute's "Visa mer" opens its trips and stats, still in Hem's stack (‹ Dina tåg).
 */
export function DinaTagScreen() {
  const { data: routes = [] } = useRoutes()
  const commutes = groupCommutes(routes, [])
  return (
    <>
      <BackHeader parent="Hem" to="/app" title="Dina tåg" lead="Dina avgångar den senaste veckan, och alla andra tåg på sträckan." />
      <Screen>
        {commutes.map((c) => (
          <Section
            key={c.key}
            title={`${c.stations[0]} – ${c.stations[1]}`}
            more={{ to: `/app/tag/${encodeURIComponent(c.routes[0].routeId)}` }}
          >
            <WeekTrains route={c.routes[0]} days={7} />
          </Section>
        ))}
      </Screen>
    </>
  )
}
