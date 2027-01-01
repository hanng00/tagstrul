import { createCalendar, type Calendar, type Month } from "./calendar"
import { covers } from "./lines"
import { cardPrice, dirTo, ends, FIRST_TRAINS, PAYER, perDay, routeKey, share, type Card, type Commute, type Hours, type Route, type Train, type TrainSource, routeFacts } from "./trains"

export type Entry = "route" | "google" | "poster" | "tip" | "return"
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
  draftCard: { days: number; price: number; per?: number } & Partial<Route>
  /** Day a claim was sent, per train. */
  sent: Record<string, number>
  paid: Record<string, number>
  denied: Record<string, true>
  /** Asked "has it come?" and they said not yet, per train. */
  snoozed: Record<string, true>
  /** One claim they tapped to say it has come. */
  answering: string | null
  /** Paid total when we last asked for a gift, and the amount just confirmed. */
  giftAsked: number
  thanks: number | null
  notify: boolean
  /** The one route the calendar shows. Without it, all of theirs. */
  look: Route | null
  /** Looking at any route's month, before they have an account. */
  peek: (Route & { out?: number; home?: number; price: number }) | null
  /** Train whose "how late were you?" is open, train unfolded, field being edited. */
  asking: string | null
  open: string | null
  edit: string | null
  /** Late trains outside the usual hours are shown. */
  more: boolean
  /** Direction shown in Alla tåg. */
  segment: string | null
  /** The train a tip was about. */
  tip: { day: number; time: string; to: string } | null
  live: string | null
  codeSent: boolean
  just: { ids: string[]; kr: number } | null
  /** Day no saved card covers. */
  needDay: number | null
  commute: { index: number | null; draft: Commute; from: "profile" | "done" | "days" } | null
  form: Record<string, string>
  undo: Partial<State> | null
  toast: { text: string; undo?: boolean; n: number } | null
  /** They have chosen a day themselves, so we leave it alone. */
  touched: boolean
  /* What the backend knows. Empty in Storybook. */
  signedIn: boolean
  /** Shown on the button while something is on its way. */
  busy: string | null
  problem: { text: string; link?: { label: string; url: string } } | null
  claimIds: Record<string, string>
  /** What a claim is estimated at, when it isn't worked out from the card here. */
  amounts: Record<string, number>
  /** Trips saved for later, with the id the backend gave them. */
  saved: Record<string, string>
  /** Trains they said they weren't on. */
  skipped: Record<string, true>
}

/** Morning towards one end, afternoon back. Guessed from the trips they pick, never asked and never shown. */
const DEFAULT_OUT: [number, number] = [7, 9]
const DEFAULT_BACK: [number, number] = [16, 18]

/** Everything worked out from the state. */
export function view(source: TrainSource, cal: Calendar, s: State) {
  const trains = (r: Route) => source.trains(r.a, r.b)
  const trainsOn = (r: Route, i: number) => (i < 0 ? source.older?.(r.a, r.b, i) : trains(r)[i]) ?? []
  const find = (id: string): Train => {
    const [key, day] = id.split("|")
    const [a, b] = key.split("+")
    return (trainsOn({ a, b }, Number(day)).find((t) => t.id === id) ?? source.live?.known(id))!
  }
  const lookKey = s.member && s.look && routeKey(s.look.a, s.look.b)
  const shown: Route[] = !s.member ? [s.route] : s.look ? [s.look] : s.commutes
  /** Not a route they travel, just one to look at. */
  const foreign = !!lookKey && !s.commutes.some((c) => routeKey(c.a, c.b) === lookKey)
  /** The cards valid on a route, whatever the day. */
  const cardsOn = (route: string) => {
    const [a, b] = ends(route)
    const theirs = s.commutes.some((c) => routeKey(c.a, c.b) === route)
    return s.cards.filter((c) => covers(c, { a, b }) || (c.anywhere && theirs))
  }
  /** No card for what's shown: every amount is there to see, but not to claim. A new user's card is asked for last, so nothing is locked before it. */
  const locked = s.member && (s.cards.length ? shown.every((r) => !cardsOn(routeKey(r.a, r.b)).length) : foreign)
  const routes: Route[] = s.peek ? [s.peek] : shown
  const routeOf = (t: Train) => [...routes, ...s.commutes].find((r) => routeKey(r.a, r.b) === t.route)
  /** Picked or claimed, also on stretches that aren't their commute. */
  const marked = [...new Set([...s.picks, ...Object.keys(s.sent)])].map(find)
  const onDay = (i: number) => {
    const day = shown.flatMap((r) => trainsOn(r, i))
    const more = marked.filter((t) => t.day === i && (!lookKey || t.route === lookKey) && !day.some((q) => q.id === t.id))
    return [...day, ...more].sort((p, q) => p.dep - q.dep)
  }
  /** The card valid that day, on the route if one is given. With several, the one for just that route comes first. */
  const cardFor = (day: number, route?: string) => {
    const valid = (route ? cardsOn(route) : s.cards).filter((c) => day >= c.from && day < c.from + c.days)
    return valid.find((c) => routeKey(c.a, c.b) === route) ?? valid[0]
  }
  const covered = (t: Train) => !!cardFor(t.day, t.route)
  const dayPrice = (day: number, route?: string) => {
    if (s.peek) return s.peek.price / 30
    const card = cardFor(day, route) ?? (route ? cardsOn(route) : s.cards).at(-1)
    if (card) return perDay(card)
    if (route && (s.cards.length || locked)) return cardPrice(...ends(route)) / 30
    return perDay(s.draftCard)
  }
  const minutes = (t: Train) => (t.cancelled ? (s.lateness[t.id] ?? t.delay) : t.delay)
  const kr = (t: Train) => s.amounts[t.id] ?? Math.round(dayPrice(t.day, t.route) * share(minutes(t)))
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
  const inHours = (t: Train) => (s.member && !foreign ? usual(t) : cal.weekend(t.day) || t.dep < 600 || (t.dep >= 870 && t.dep < 1170))
  /** Late enough and not claimed. Whether there's still time to claim it is another matter. */
  const worth = (t: Train) => t.pays && !taken(t)
  /** Late enough already, but not there yet, so it can't be claimed until it is. */
  const waits = (t: Train) => !!t.waiting && !t.pays && t.delay >= 20 && !taken(t)
  /**
   * What decides if a late train can be claimed, in the order it's shown. `ok` is null for what we
   * can't know yet. The calendar's green days, the sums and the list on a train all come from here.
   */
  const checks = (t: Train) => {
    const asks = s.cards.length > 0 || locked
    const route = !asks ? null : cardsOn(t.route).length > 0
    return [
      { id: "late", ok: t.pays || (waits(t) ? null : false) },
      { id: "route", ok: route },
      { id: "day", ok: route ? covered(t) : null },
      { id: "window", ok: cal.daysLeft(t.day) >= 0 },
    ] as { id: "late" | "route" | "day" | "window"; ok: boolean | null }[]
  }
  /** The card being added is for a trip they picked, so the claim goes once it's saved. */
  const cardClaims = s.needDay != null && s.picks.map(find).some((t) => t.day === s.needDay && !covered(t))
  const claimable = (t: Train) => worth(t) && checks(t).every((c) => c.ok !== false)
  /** Why no card covers a route on a day. */
  const cardNote = (day: number, route: string) => {
    const cards = cardsOn(route)
    const last = s.cards.at(-1)
    if (!last) return "Du har inget Movingo-kort här än."
    if (!cards.length) return `Ditt kort gäller bara ${last.a}–${last.b}.`
    if (cards.every((c) => c.from > day)) return `Ditt kort började gälla ${cal.date(Math.min(...cards.map((c) => c.from)))}.`
    if (cards.every((c) => c.from + c.days <= day)) return `Ditt kort gällde till och med ${cal.date(Math.max(...cards.map((c) => c.from + c.days - 1)))}.`
    return "Inget av dina kort gällde den dagen."
  }
  const lateOn = (i: number) => onDay(i).filter((t) => t.pays && inHours(t))
  /** Late trains at their hours they haven't claimed, one per trip. UL's they send themselves. */
  const left = s.member
    ? cal.days
        .flatMap((d) => onDay(d.i))
        .filter((t) => claimable(t) && usual(t) && !s.skipped[t.id] && t.operator !== "sl")
        .filter((t, i, all) => all.findIndex((q) => same(q, t)) === i)
    : []
  /** Months with trains or claims in them, up to this one, and the one the selected day is in. */
  const months = cal.months(Math.min(cal.fromIso(FIRST_TRAINS) ?? 0, ...sentTrains.map((t) => t.day)))
  const at = months.findIndex((m) => s.sel >= m.first && s.sel < m.first + m.days)
  const month = months[at] ?? months[months.length - 1]
  const inMonth = (t: Train) => t.day >= month.first && t.day < month.first + month.days && (!lookKey || t.route === lookKey)
  const monthDays = Array.from({ length: month.days }, (_, i) => month.first + i).filter((i) => i <= cal.today)
  /** The newest day in a month with something in it: money to claim, then a claim, then a late train. */
  const bestDay = (m: Month) => {
    const days = Array.from({ length: m.days }, (_, i) => m.first + i).filter((i) => i <= cal.today)
    const newest = (has: (i: number) => boolean) => days.filter(has).at(-1)
    return (
      newest((i) => left.some((t) => t.day === i)) ??
      newest((i) => sentTrains.some((t) => t.day === i && shown.some((r) => routeKey(r.a, r.b) === t.route))) ??
      newest((i) => onDay(i).some((t) => t.pays && inHours(t))) ??
      days.at(-1)!
    )
  }
  /** The day to open on: today when its trains are late, then the newest in this month with money left. Never another month, so it's clear which one is shown. */
  const openOn = () => {
    if (onDay(cal.today).some((t) => (worth(t) || waits(t)) && inHours(t))) return cal.today
    const first = cal.today - cal.dayOfMonth(cal.today) + 1
    // A route they only look at has no money of theirs to point to, so it opens on its newest late day.
    if (locked) return cal.days.filter((d) => lateOn(d.i).length).at(-1)?.i ?? cal.today
    return left.filter((t) => t.day >= first).at(-1)?.day ?? cal.today
  }
  /** The newest month with money left and its newest day with some, when the month shown has none. */
  const elsewhere = () => {
    const day = left.at(-1)?.day
    if (day == null || left.some(inMonth)) return null
    const m = months.find((x) => day >= x.first && day < x.first + x.days)!
    return { day, month: m.name.split(" ")[0].toLowerCase(), kr: left.filter((t) => t.day >= m.first).reduce((n, t) => n + kr(t), 0) }
  }
  /** What the bar under the month shows. */
  const monthMoney = () => {
    const mine = (ids: string[]) => ids.filter((id) => inMonth(find(id)))
    return { paid: sum(mine(paidIds), paidKr), way: sum(mine(wayIds)), left: left.filter(inMonth).reduce((n, t) => n + kr(t), 0) }
  }
  /** The most someone could have got: the best late train each way, each weekday. */
  const mostOf = (days: number[]) =>
    days
      .filter((i) => !cal.weekend(i))
      .flatMap((i) => {
        const day = onDay(i).filter((t) => t.pays && inHours(t))
        return [0, 1].map((dir) => Math.max(0, ...day.filter((t) => t.dir === dir).map(kr)))
      })
      .reduce((n, x) => n + x, 0)
  const monthMost = () => mostOf(monthDays)
  /** The same for every day that can still be claimed. */
  const mostNow = () => mostOf(cal.days.filter((d) => !d.future && cal.daysLeft(d.i) >= 0).map((d) => d.i))
  const facts = () => routeFacts(cal.days.filter((d) => !d.future && cal.daysLeft(d.i) >= 0).map((d) => trains(s.route)[d.i] ?? []), cardPrice(s.route.a, s.route.b), cal.weekend)
  /** Their cards for a route, if there are days in the month they can still claim with them. */
  const ticketsFor = (r: Route) => [
    ...new Set(monthDays.filter((i) => cal.daysLeft(i) >= 0).map((i) => cardFor(i, routeKey(r.a, r.b))).filter((c) => c != null)),
  ]
  /** The cards behind the ticket: the selected day's first, or the newest when none covers it. */
  const tickets = () => {
    const all = [...new Set(shown.flatMap(ticketsFor))].sort((p, q) => q.from - p.from)
    const own = all.find((c) => shown.some((r) => cardFor(s.sel, routeKey(r.a, r.b)) === c))
    return { own: !!own, cards: own ? [own, ...all.filter((c) => c !== own)] : all }
  }
  const due = s.answering ? [s.answering] : wayIds.filter((id) => !s.snoozed[id] && s.sent[id] <= cal.today - 7)
  const payers = (ids: string[]) => [...new Set(ids.map((id) => PAYER[find(id).operator]))].join(" och ") || PAYER.malartag
  const status = (id: string) => (s.denied[id] ? "denied" : s.paid[id] != null ? "paid" : "sent") as "denied" | "paid" | "sent"
  /** Late weekday trains one way on a commute, and how many of them its hours catch. */
  const caught = (c: Commute, dir: 0 | 1) => {
    const h = c.hours[dir]
    const late = cal.days.filter((d) => !cal.weekend(d.i)).flatMap((d) => (trains(c)[d.i] ?? []).filter((t) => t.dir === dir && t.pays))
    return { late: late.length, caught: late.filter((t) => h && t.dep >= h[0] * 60 && t.dep < h[1] * 60).length, ready: !cal.days.some((d) => !d.future && source.live?.loading(c, d.i)) }
  }
  /** The trip a tip to a friend is about: the newest one claimed. */
  const shareable = [...wayIds, ...paidIds].map(find).sort((p, q) => q.day - p.day)[0] ?? (s.live ? find(s.live) : undefined)
  const latestCard = s.cards.at(-1)
  const card = cardFor(cal.today) ?? latestCard
  const onCard = (id: string) => (cardFor(find(id).day, find(id).route) ?? cardFor(find(id).day)) === card
  const cardShare = card && {
    paid: sum(paidIds.filter(onCard), paidKr) / card.price,
    way: sum(wayIds.filter(onCard)) / card.price,
  }
  const cardRoute = (c: Partial<Route>): Route => (c.a && c.b ? { a: c.a, b: c.b } : s.member ? s.commutes[0] : s.route)
  const defaultHours = (r: Route): Hours => {
    const back = dirTo(r)
    return { [1 - back]: DEFAULT_OUT, [back]: DEFAULT_BACK }
  }
  /** Weekday departures that keep coming back, so someone can say which one is theirs. */
  const departures = (r: Route, dir: 0 | 1) => {
    const count = new Map<number, number>()
    const weekdays = cal.days.filter((d) => !cal.weekend(d.i)).map((d) => (trains(r)[d.i] ?? []).filter((t) => t.dir === dir)).filter((l) => l.length)
    for (const t of weekdays.flat()) count.set(t.dep, (count.get(t.dep) ?? 0) + 1)
    return [...count].filter(([, n]) => n >= weekdays.length / 4).map(([dep]) => dep).sort((p, q) => p - q)
  }
  const peekLegs = () => {
    if (!s.peek) return []
    const back = dirTo(s.peek)
    return [
      { dir: (1 - back) as 0 | 1, chosen: s.peek.out, near: 450, to: s.peek.b, field: "out" as const },
      { dir: back, chosen: s.peek.home, near: 1000, to: s.peek.a, field: "home" as const },
    ].map((l) => {
      const times = departures(s.peek!, l.dir)
      const dep = l.chosen ?? [...times].sort((p, q) => Math.abs(p - l.near) - Math.abs(q - l.near))[0]
      return { ...l, dep, times: dep == null || times.includes(dep) ? times : [...times, dep].sort((p, q) => p - q) }
    })
  }
  /** The two trains someone would have taken every weekday. */
  const peekDay = (i: number) => {
    if (!s.peek || cal.weekend(i)) return []
    const day = trains(s.peek)[i] ?? []
    return peekLegs()
      .flatMap((l) => {
        // The minute can move a little from day to day.
        const off = (t: Train) => Math.abs(t.dep - l.dep)
        return day.filter((t) => t.dir === l.dir && off(t) <= 12).sort((p, q) => off(p) - off(q)).slice(0, 1)
      })
      .sort((p, q) => p.dep - q.dep)
  }
  const loading = (i: number) => !cal.days[i]?.future && routes.some((r) => source.live?.loading(r, i))
  const failed = (i: number) => routes.some((r) => source.live?.failed(r, i))
  const tip = s.tip && onDay(s.tip.day).find((t) => t.time === s.tip!.time && t.to === s.tip!.to)
  return {
    loading, failed, shareable, status, caught, tip: tip ?? null,
    /** Some days are still on their way. */
    pending: cal.days.some((d) => loading(d.i)),
    anyFailed: cal.days.some((d) => failed(d.i)),
    bestDay, openOn, elsewhere, waits, locked, foreign, shown, worth, covered, cardsOn, checks, cardNote, cardClaims, months, month, monthDays, monthMoney, monthMost, mostNow, facts, ticketsFor, tickets,
    cal, trains, find, routeOf, dirTo, onDay, cardFor, dayPrice, minutes, kr, paidKr, sum, same, sentIds, paidIds, wayIds, taken, usual,
    inHours, claimable, lateOn, left, due, payers, latestCard, card, cardShare, cardRoute, defaultHours, peekLegs, peekDay,
    /** The arrow points at the station's place in the route picker. */
    pointsLeft: (t: Train) => routeOf(t)?.a === t.to,
    noTrains: (r: Route) => trains(r).every((d) => d.length === 0) && !cal.days.some((d) => source.live?.loading(r, d.i) || source.live?.failed(r, d.i)),
    nextCardFrom: latestCard ? latestCard.from + latestCard.days : cal.today,
  }
}
export type View = ReturnType<typeof view>

export function fresh(cal: Calendar): State {
  return {
    entry: "google", screen: "days", back: false, route: { a: "Uppsala", b: "Stockholm" }, sel: cal.today - 1, way: 1, picks: [], lateness: {},
    member: false, person: { name: "", swish: "", personalNumber: "", email: "" }, commutes: [], cards: [], draftCard: { days: 30, price: 2560 },
    sent: {}, paid: {}, denied: {}, snoozed: {}, answering: null, giftAsked: 0, thanks: null, notify: true, look: null, peek: null, asking: null, open: null,
    edit: null, more: false, segment: null, tip: null, live: null, codeSent: false, just: null, needDay: null, commute: null, form: {}, undo: null, toast: null,
    touched: false, signedIn: false, busy: null, problem: null, claimIds: {}, amounts: {}, saved: {}, skipped: {},
  }
}

export const SAMPLE_PERSON: Person = { name: "Kim Berg", swish: "070-123 45 67", personalNumber: "19900101", email: "kim@exempel.se" }

/** Someone who has claimed for most of a month. */
export function returning(source: TrainSource): State {
  const cal = createCalendar(source.now)
  const s = fresh(cal)
  Object.assign(s, { entry: "return", member: true, person: SAMPLE_PERSON, commutes: [{ ...s.route, hours: view(source, cal, s).defaultHours(s.route) }] })
  s.cards = [{ id: "sample", days: 30, price: 2560, from: 1, number: "BWTF8E962", ...s.route }]
  const v = view(source, cal, s)
  const mine = v.left.filter((t) => t.day > 0 && t.day <= cal.today - 8)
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
    if (t) Object.assign(s, { tip: { day: t.day, time: t.time, to: t.to }, sel: t.day, route: { a: t.to, b: t.from } })
  }
  return s
}
