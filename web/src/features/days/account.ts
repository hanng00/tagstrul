import { getTravelDays } from "@/data/travel-days"
import type { Claim, Delay, MovingoCard, MovingoCardType, Profile, Route as SavedRoute } from "@/types"
import type { Calendar } from "./calendar"
import { trainId } from "./live-trains"
import type { Person } from "./state"
import { cardDays, dirTo, ends, minutesOf, routeKey, shortName, type Card, type Commute, type Route, type Train } from "./trains"

/** Everything the backend has saved for someone, before it's turned into what the screens use. */
export interface Saved {
  profile: Profile
  routes: SavedRoute[]
  cards: MovingoCard[]
  claims: Claim[]
  delays: Delay[]
}

export interface Account {
  person: Person
  commutes: Commute[]
  /** They had no commute saved, so the one above is a guess. */
  assumed: boolean
  /** Notifications are on, on this phone. */
  notify: boolean
  /** Asked "has it come?" less than a week ago. */
  snoozed: Record<string, true>
  cards: Card[]
  sent: Record<string, number>
  paid: Record<string, number>
  denied: Record<string, true>
  claimIds: Record<string, string>
  amounts: Record<string, number>
  lateness: Record<string, number>
  saved: Record<string, string>
  skipped: Record<string, true>
  /** Has used Tågstrul before: a commute, a card, a claim or a saved trip. */
  known: boolean
  /** Trains from claims and saved trips, by id. */
  trains: Map<string, Train>
  /** The delay a notification was about, as a train. */
  asked: string | null
}

type Leg = Pick<SavedRoute, "fromStation" | "toStation" | "departureTime" | "hours">

/** Rough hours for a saved route. Older ones only have an exact time: half an hour before it, rounded down, and two hours on. */
export function hoursOf(r: Leg, fallback: [number, number]): [number, number] {
  if (r.hours) return r.hours
  if (!r.departureTime) return fallback
  const from = Math.max(0, Math.floor((minutesOf(r.departureTime) - 30) / 60))
  return [from, Math.min(24, from + 2)]
}

/** Both directions between two stations are one commute. The one that leaves earliest is first. */
export function commutesOf(routes: SavedRoute[]): Commute[] {
  const groups = new Map<string, SavedRoute[]>()
  for (const r of [...routes].sort((x, y) => (x.departureTime ?? "99").localeCompare(y.departureTime ?? "99"))) {
    const key = routeKey(shortName(r.fromStation), shortName(r.toStation))
    groups.set(key, [...(groups.get(key) ?? []), r])
  }
  return [...groups].map(([key, legs]) => {
    // the backend returns the two directions in any order, so the ends keep a fixed one
    const [a, b] = ends(key)
    const back = dirTo({ a, b })
    const hours: Commute["hours"] = {}
    for (const r of legs) {
      const home = shortName(r.toStation) === a
      const dir = home ? back : ((1 - back) as 0 | 1)
      const h = hoursOf(r, home ? [16, 18] : [7, 9])
      const was = hours[dir]
      hours[dir] = was ? [Math.min(was[0], h[0]), Math.max(was[1], h[1])] : h
    }
    return { a, b, hours }
  })
}

/** What to divide a card's price by, from its length and first day. */
export const perFor = (c: Pick<Card, "days" | "per">, firstDay: string) => getTravelDays(cardType(c), firstDay)
export const cardType = (c: Pick<Card, "days" | "per">): MovingoCardType =>
  c.per === 10 ? "movingo-5-30" : ({ 365: "movingo-year", 90: "movingo-90", 30: "movingo-30" } as const)[cardDays(c.days) as 365 | 90 | 30]

export function cardOf(c: MovingoCard, cal: Calendar, route: Route): Card {
  const from = cal.fromIso(c.purchaseDate.slice(0, 10)) ?? 0
  const until = cal.fromIso(c.expiryDate.slice(0, 10)) ?? from
  return {
    id: c.cardId,
    days: until - from + 1,
    per: getTravelDays(c.cardType, c.purchaseDate),
    price: c.price,
    from,
    number: c.movingoId,
    a: c.fromStation ? shortName(c.fromStation) : route.a,
    b: c.toStation ? shortName(c.toStation) : route.b,
    ...(c.fromStation && c.toStation ? {} : { anywhere: true as const }),
    ...(c.priceConfirmed === false ? { guessed: true } : {}),
  }
}

type TripRecord = Pick<Delay, "delayId" | "fromStation" | "toStation" | "date" | "scheduledDeparture" | "delayMinutes">

/** A train as far as a claim or delay remembers it. The day's own list has the rest. */
function trainOf(r: TripRecord, d: Partial<Delay> | undefined, cal: Calendar): Train | null {
  const day = cal.fromIso(r.date)
  if (day == null) return null
  const [from, to] = [shortName(r.fromStation), shortName(r.toStation)]
  const key = routeKey(from, to)
  const dir = dirTo({ a: to, b: from })
  const number = r.delayId.split("_")[1] ?? ""
  const cancelled = d?.cancelled ?? false
  return {
    id: trainId(key, day, dir, number, r.scheduledDeparture),
    route: key,
    day,
    dir,
    dep: minutesOf(r.scheduledDeparture),
    from,
    to,
    time: r.scheduledDeparture,
    plannedArrival: "",
    arrival: "",
    late: cancelled ? 0 : r.delayMinutes,
    cancelled,
    delay: cancelled ? (d?.arrivalDelayMinutes ?? 60) : r.delayMinutes,
    pays: true,
    operator: d?.operator === "sl" ? "sl" : d?.operator === "malartag" || !d ? "malartag" : "sj",
    number: number ? `Tåg ${number}` : "Tåget",
    reason: d?.disruptionReason,
  }
}

export function accountFrom(saved: Saved, cal: Calendar, options: { route: Route; asked?: string | null; snoozed?: (claimId: string) => boolean }): Account {
  const { profile, routes, cards, claims, delays } = saved
  const byId = new Map(delays.map((d) => [d.delayId, d]))
  const a: Account = {
    person: {
      name: [profile.firstName, profile.lastName].filter(Boolean).join(" "),
      swish: profile.swishPhone ?? profile.phone ?? "",
      personalNumber: profile.personalNumber ?? "",
      email: profile.email ?? "",
    },
    commutes: commutesOf(routes),
    assumed: false,
    notify: false,
    snoozed: {},
    cards: [],
    sent: {}, paid: {}, denied: {}, claimIds: {}, amounts: {}, lateness: {}, saved: {}, skipped: {},
    known: false,
    trains: new Map(),
    asked: null,
  }

  for (const c of claims) {
    const t = trainOf(c, byId.get(c.delayId), cal)
    if (!t) continue
    a.trains.set(t.id, t)
    a.claimIds[t.id] = c.claimId
    a.sent[t.id] = cal.fromIso(c.submittedAt.slice(0, 10)) ?? t.day
    a.amounts[t.id] = c.estimatedCompensation
    if (options.snoozed?.(c.claimId)) a.snoozed[t.id] = true
    if (c.status === "approved") a.paid[t.id] = c.actualCompensation ?? c.estimatedCompensation
    if (c.status === "rejected") a.denied[t.id] = true
  }
  for (const d of delays) {
    if (d.claimed || !(d.ridden || d.dismissed || d.delayId === options.asked)) continue
    const t = trainOf(d, d, cal)
    if (!t || cal.daysLeft(t.day) < 0) continue
    a.trains.set(t.id, t)
    if (d.dismissed) a.skipped[t.id] = true
    else if (d.ridden) a.saved[t.id] = d.delayId
    if (d.cancelled && d.arrivalDelayMinutes) a.lateness[t.id] = d.arrivalDelayMinutes
    if (d.delayId === options.asked && !d.dismissed) {
      a.asked = t.id
      a.saved[t.id] ??= d.delayId
    }
  }

  a.known = !!(routes.length || cards.length || claims.length || Object.keys(a.saved).length)
  if (!a.commutes.length) {
    const t = [...a.trains.values()].at(-1)
    const route = t ? { a: t.dir ? t.to : t.from, b: t.dir ? t.from : t.to } : options.route
    const back = dirTo(route)
    a.commutes = [{ ...route, hours: { [1 - back]: [7, 9], [back]: [16, 18] } }]
    a.assumed = true
  }
  a.cards = cards.map((c) => cardOf(c, cal, a.commutes[0])).sort((p, q) => p.from - q.from)
  return a
}
