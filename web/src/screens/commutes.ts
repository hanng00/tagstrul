import type { Delay, Route } from "@/types"

export interface Commute {
  key: string
  stations: [string, string]
  routes: Route[]
  lateThisMonth: number
  earnedThisMonth: number
}

/** Both directions between the same two stations belong to one commute, home first. */
export function groupCommutes(routes: Route[], delays: Delay[]): Commute[] {
  const month = new Date().toISOString().slice(0, 7)
  const groups = new Map<string, Commute>()
  // The earliest departure sets the direction: the morning trip goes from home to work.
  const byTime = [...routes].sort((a, b) => (a.departureTime ?? "99").localeCompare(b.departureTime ?? "99"))
  for (const route of byTime) {
    const stations = [route.fromStation, route.toStation].sort() as [string, string]
    const key = stations.join("|")
    const group =
      groups.get(key) ??
      { key, stations: [route.fromStation, route.toStation] as [string, string], routes: [], lateThisMonth: 0, earnedThisMonth: 0 }
    group.routes.push(route)
    groups.set(key, group)
  }
  for (const group of groups.values()) {
    const ids = new Set(group.routes.map((r) => r.routeId))
    const late = delays.filter(
      (d) => ids.has(d.routeId) && d.date.startsWith(month) && (d.claimable || d.claimed)
    )
    group.lateThisMonth = late.length
    group.earnedThisMonth = late.reduce((s, d) => s + d.estimatedCompensation, 0)
    group.routes.sort((a, b) => (a.departureTime ?? "99").localeCompare(b.departureTime ?? "99"))
  }
  return [...groups.values()]
}
