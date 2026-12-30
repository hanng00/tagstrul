import { createCalendar, type Calendar } from "./calendar"
import { PAYER, routeKey, share, type Card, type Commute, type Hours, type Route, type Train, type TrainSource } from "./trains"

export type Entry = "google" | "poster" | "tip" | "return"
export type Screen =
  | "days" | "all" | "email" | "who" | "card" | "done" | "push" | "ask" | "money" | "thanks"
  | "profile" | "commute" | "cardDetails" | "nextCard" | "tip" | "login"

export interface Person {
  name: string
  swish: string
  personalNumber: string
  email: string
}

export interface State {
  entry: Entry
  screen: Screen
  /** Which way the last screen change went, for the slide. */
  back: boolean
  route: Route
  /** The selected day, and which way we moved to get there. */
  sel: number
  way: 1 | -1
  picks: string[]
  /** A cancelled train's delay, when they said something other than the next train. */
  lateness: Record<string, number>
  member: boolean
  person: Person
  commutes: Commute[]
  cards: Card[]
  /** The card being filled in. No route until they change it: then it follows the commute. */
  draftCard: { days: number; price: number } & Partial<Route>
  /** Day a claim was sent, per train. */
  sent: Record<string, number>
  paid: Record<string, number>
  denied: Record<string, true>
  /** Asked "has it come?" and they said not yet. */
  snoozed: boolean
  /** One claim they tapped to say it has come. */
  answering: string | null
  /** Paid total when we last asked for a gift, and the amount just confirmed. */
  giftAsked: number
  thanks: number | null
  notify: boolean
  /** Looking at any route's month. */
  peek: (Route & { out: number; home: number; price: number }) | null
  /** Train whose "how late were you?" is open, train unfolded, field being edited. */
  asking: string | null
  open: string | null
  edit: string | null
  /** Late trains outside the usual hours are shown. */
  more: boolean
  /** Direction shown in Alla tåg. */
  segment: string | null
  tip: string | null
  live: string | null
  codeSent: boolean
  just: { ids: string[]; kr: number } | null
  /** Day no saved card covers. */
  needDay: number | null
  commute: { index: number | null; draft: Commute; from: "profile" | "done" } | null
  form: Record<string, string>
  undo: Partial<State> | null
  toast: { text: string; undo?: boolean; n: number } | null
}

/** Morning towards one end, afternoon back. Guessed from the trips they pick, never asked and never shown. */
const DEFAULT_OUT: [number, number] = [7, 9]
const DEFAULT_BACK: [number, number] = [16, 18]

/** Everything worked out from the state. */
export function view(source: TrainSource, cal: Calendar, s: State) {
  const trains = (r: Route) => source.trains(r.a, r.b)
  const find = (id: string): Train => {
    const [key, day] = id.split("|")
    const [a, b] = key.split("+")
    return source.trains(a, b)[Number(day)].find((t) => t.id === id)!
  }
  const routes: Route[] = s.peek ? [s.peek] : s.member ? s.commutes : [s.route]
  const routeOf = (t: Train) => routes.find((r) => routeKey(r.a, r.b) === t.route)
  /** The direction that leads to the route's first station. */
  const dirTo = (r: Route): 0 | 1 => trains(r).flat().find((t) => t.to === r.a)?.dir ?? 1
  const onDay = (i: number) => (s.member ? s.commutes : [s.route]).flatMap((r) => trains(r)[i] ?? []).sort((p, q) => p.dep - q.dep)
  const cardFor = (day: number) => s.cards.find((c) => day >= c.from && day < c.from + c.days)
  const dayPrice = (day: number) => {
    if (s.peek) return s.peek.price / 30
    const c = cardFor(day) ?? s.draftCard
    return c.price / c.days
  }
  const minutes = (t: Train) => (t.cancelled ? (s.lateness[t.id] ?? t.delay) : t.delay)
  const kr = (t: Train) => Math.round(dayPrice(t.day) * share(minutes(t)))
  const paidKr = (t: Train) => s.paid[t.id] ?? kr(t)
  const sum = (ids: string[], f = kr) => ids.reduce((n, id) => n + f(find(id)), 0)
  const same = (p: Train, q: Train) => p.day === q.day && p.dir === q.dir && p.route === q.route
  const sentIds = Object.keys(s.sent)
  const paidIds = Object.keys(s.paid)
  const wayIds = sentIds.filter((id) => s.paid[id] == null && !s.denied[id])
  const sentTrains = sentIds.map(find)
  /** Nobody was on two trains the same way the same day. */
  const taken = (t: Train) => sentTrains.some((q) => same(q, t))
  const usual = (t: Train) => {
    const h = s.commutes.find((r) => routeKey(r.a, r.b) === t.route)?.hours[t.dir]
    return !!h && !cal.weekend(t.day) && t.dep >= h[0] * 60 && t.dep < h[1] * 60
  }
  /** Rough hours: theirs once we know them, until then the rush. */
  const inHours = (t: Train) => (s.member ? usual(t) : cal.weekend(t.day) || t.dep < 600 || (t.dep >= 870 && t.dep < 1170))
  const claimable = (t: Train) => t.pays && !taken(t)
  const lateOn = (i: number) => onDay(i).filter((t) => t.pays && inHours(t))
  /** Late trains at their hours they haven't claimed, one per trip. UL's they send themselves. */
  const left = s.member
    ? cal.days
        .flatMap((d) => onDay(d.i))
        .filter((t) => claimable(t) && usual(t) && t.operator !== "sl")
        .filter((t, i, all) => all.findIndex((q) => same(q, t)) === i)
    : []
  const due = s.answering ? [s.answering] : s.snoozed ? [] : wayIds.filter((id) => s.sent[id] <= cal.today - 7)
  const payers = (ids: string[]) => [...new Set(ids.map((id) => PAYER[find(id).operator]))].join(" och ") || PAYER.malartag
  const latestCard = s.cards.at(-1)
  const card = cardFor(cal.today) ?? latestCard
  const onCard = (id: string) => cardFor(find(id).day) === card
  const cardShare = card && {
    paid: sum(paidIds.filter(onCard), paidKr) / card.price,
    way: sum(wayIds.filter(onCard)) / card.price,
  }
  const cardRoute = (c: Partial<Route>): Route => (c.a && c.b ? { a: c.a, b: c.b } : s.member ? s.commutes[0] : s.route)
  const defaultHours = (r: Route): Hours => {
    const back = dirTo(r)
    return { [1 - back]: DEFAULT_OUT, [back]: DEFAULT_BACK }
  }
  const peekLegs = () => {
    if (!s.peek) return []
    const back = dirTo(s.peek)
    return [
      { dir: (1 - back) as 0 | 1, slot: s.peek.out, to: s.peek.b, field: "out" as const },
      { dir: back, slot: s.peek.home, to: s.peek.a, field: "home" as const },
    ]
  }
  const slotTime = (dir: 0 | 1, slot: number) => 360 + (dir ? 11 : 10) + 30 * slot
  /** The two trains someone would have taken every weekday. */
  const peekDay = (i: number) => {
    if (!s.peek || cal.weekend(i)) return []
    const day = trains(s.peek)[i] ?? []
    return peekLegs()
      .flatMap((l) => day.filter((t) => t.dir === l.dir && t.dep === slotTime(l.dir, l.slot)))
      .sort((p, q) => p.dep - q.dep)
  }
  return {
    cal, trains, find, routeOf, dirTo, onDay, cardFor, dayPrice, minutes, kr, paidKr, sum, same, sentIds, paidIds, wayIds, taken, usual,
    inHours, claimable, lateOn, left, due, payers, latestCard, card, cardShare, cardRoute, defaultHours, peekLegs, slotTime, peekDay,
    /** The arrow points at the station's place in the route picker. */
    pointsLeft: (t: Train) => routeOf(t)?.a === t.to,
    noTrains: (r: Route) => trains(r).every((d) => d.length === 0),
    nextCardFrom: latestCard ? latestCard.from + latestCard.days : cal.today,
  }
}
export type View = ReturnType<typeof view>

export function fresh(cal: Calendar): State {
  return {
    entry: "google", screen: "days", back: false, route: { a: "Uppsala", b: "Stockholm" }, sel: cal.today - 1, way: 1, picks: [], lateness: {},
    member: false, person: { name: "", swish: "", personalNumber: "", email: "" }, commutes: [], cards: [], draftCard: { days: 30, price: 2560 },
    sent: {}, paid: {}, denied: {}, snoozed: false, answering: null, giftAsked: 0, thanks: null, notify: true, peek: null, asking: null, open: null,
    edit: null, more: false, segment: null, tip: null, live: null, codeSent: false, just: null, needDay: null, commute: null, form: {}, undo: null, toast: null,
  }
}

export const SAMPLE_PERSON: Person = { name: "Kim Berg", swish: "070-123 45 67", personalNumber: "19900101", email: "kim@exempel.se" }

/** Someone who has claimed for most of a month. */
export function returning(source: TrainSource): State {
  const cal = createCalendar(source.now)
  const s = fresh(cal)
  Object.assign(s, { entry: "return", member: true, person: SAMPLE_PERSON, commutes: [{ ...s.route, hours: view(source, cal, s).defaultHours(s.route) }] })
  s.cards = [{ days: 30, price: 2560, from: 1, number: "BWTF8E962", ...s.route }]
  const v = view(source, cal, s)
  const mine = v.left.filter((t) => t.day > 0 && t.day <= cal.today - 8 && v.pointsLeft(t))
  mine.forEach((t, i) => {
    s.sent[t.id] = Math.min(cal.today - 7, t.day + 1)
    if (i < mine.length - 1) s.paid[t.id] = v.kr(t)
  })
  s.live = v.onDay(cal.today).find((t) => t.dir === 1 && t.time === "16:41")?.id ?? null
  s.sel = view(source, cal, s).left.at(-1)?.day ?? cal.today
  return s
}

/** How each way in starts. All of them share the same screens. */
export function startAs(entry: Entry, source: TrainSource): State {
  const cal = createCalendar(source.now)
  if (entry === "return") return { ...returning(source), screen: "push" }
  const s = { ...fresh(cal), entry }
  if (entry === "tip") {
    const t = view(source, cal, s).onDay(cal.today - 1).find((t) => t.dir === 1 && t.time === "17:11")
    if (t) Object.assign(s, { tip: t.id, sel: t.day, route: { a: t.to, b: t.from } })
  }
  return s
}
