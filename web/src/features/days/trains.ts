export interface Train {
  id: string
  /** The two stations, sorted, so both directions share it. */
  route: string
  day: number
  /** One of the route's two directions. */
  dir: 0 | 1
  /** Minutes after midnight. */
  dep: number
  from: string
  to: string
  time: string
  plannedArrival: string
  arrival: string
  late: number
  cancelled: boolean
  /** The next train that ran, for a cancelled one. */
  next?: { time: string; arrival: string; /** It hasn't arrived, so the arrival is only expected. */ waiting?: boolean }
  /** How late you got there: the train's delay, or for a cancelled train the next one that ran. */
  delay: number
  /** Late enough for money back. */
  pays: boolean
  /** It, or the next train for a cancelled one, hasn't arrived yet. `delay` is how late it is so far. */
  waiting?: boolean
  operator: "malartag" | "sj" | "sl"
  /** "Mälartåg 834" */
  number: string
  reason?: string
}

export interface TrainSource {
  now: Date
  /** Every departure both ways, one list per day of the calendar. */
  trains(a: string, b: string): Train[][]
  /** The same for one day before the calendar starts, which has a negative place. */
  older?(a: string, b: string, day: number): Train[]
  /** Trains that come over the network. A source without these has everything from the start. */
  live?: {
    /** Fetches the calendar's weeks, or the older weeks given. */
    load(routes: Route[], weeks?: number[]): void
    loading(r: Route, day: number): boolean
    failed(r: Route, day: number): boolean
    retry(): void
    /** Asks again for this week's trains, without showing that it does. */
    refresh(): void
    /** A train we know from a claim, for when it's too old to be listed. */
    known(id: string): Train | undefined
    subscribe(fn: () => void): () => void
    version(): number
  }
}

export interface Route {
  a: string
  b: string
}

/** Rough hours someone travels, per direction. */
export type Hours = Partial<Record<0 | 1, [number, number]>>

export interface Commute extends Route {
  hours: Hours
}

export interface Card extends Route {
  id: string
  /** How long it's valid. */
  days: number
  /** What the price is divided by, when it isn't the number of days. */
  per?: number
  price: number
  /** First valid day, as a calendar index. */
  from: number
  number: string
  /** We filled in the price once, so it should be checked. */
  guessed?: boolean
  /** Saved without stations, so it counts for all of their commutes. */
  anywhere?: true
}

/** Stations a Movingo card reaches, by the name the backend knows them by. */
const FULL_NAMES = [
  "Arboga", "Arlanda C", "Barkarby", "Bålsta", "Enköping", "Eskilstuna C", "Flemingsberg", "Flen", "Furuvik", "Gnesta", "Gävle C", "Hallsberg", "Heby",
  "Hälleforsnäs", "Katrineholm C", "Knivsta", "Kolbäck", "Kolmården", "Kumla", "Kungsör", "Kvicksund", "Köping", "Laxå", "Linköping C", "Läggesta",
  "Marma", "Mehedeby", "Morgongåva", "Märsta", "Norrköping C", "Nykvarn", "Nyköping C", "Ransta", "Sala", "Skutskär", "Skyttorp", "Stockholm C",
  "Storvreta", "Strängnäs", "Sundbyberg", "Södertälje Syd", "Tierp", "Tobo", "Uppsala C", "Vagnhärad", "Vattholma", "Vingåker", "Västerås C",
  "Älvkarleby", "Örbyhus", "Örebro C", "Örebro S",
].sort((a, b) => a.localeCompare(b, "sv"))
/** First in the station list. */
export const COMMON_STATIONS = ["Stockholm", "Uppsala", "Västerås", "Enköping", "Eskilstuna"]
const fullNames = new Map<string, string>()

/** "Stockholm C" is shown as Stockholm. */
export function shortName(full: string) {
  const short = full.replace(/ C$/, "")
  if (!fullNames.has(short)) fullNames.set(short, full)
  return short
}
export const STATIONS = FULL_NAMES.map(shortName)
export const fullName = (short: string) => fullNames.get(short) ?? short

/**
 * 30-day prices we know. Anything else starts from the most common card. The first two are 2026's.
 * The rest are only published from 12 January 2027: malardalstrafik.se/en/news/new-fares-from-12-january-2027/
 */
export const CARD_PRICES: Record<string, number> = {
  "Stockholm+Uppsala": 2560,
  "Stockholm+Västerås": 3300,
  "Eskilstuna+Stockholm": 3570,
  "Nyköping+Stockholm": 3320,
  "Eskilstuna+Västerås": 1570,
}
export const cardPrice = (a: string, b: string) => CARD_PRICES[routeKey(a, b)] ?? 2560

/** The first day we have trains for. */
export const FIRST_TRAINS = "2026-11-26"

export const PAYER = { malartag: "Mälardalstrafik", sj: "SJ", sl: "UL" } as const

export const routeKey = (a: string, b: string) => [a, b].sort().join("+")
/** A route's two ends in a fixed order. Direction 1 leads to the first one. Stockholm is never first. */
export function ends(key: string): [string, string] {
  const [p, q] = key.split("+")
  return p === "Stockholm" ? [q, p] : [p, q]
}
/** The direction that leads to the route's first station. */
export const dirTo = (r: Route): 0 | 1 => (ends(routeKey(r.a, r.b))[0] === r.a ? 1 : 0)
/** The kind of card a number of days belongs to. A year can be 366. */
export const cardDays = (n: number) => (n >= 365 ? 365 : n >= 90 ? 90 : 30)
export const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
export const perDay = (c: Pick<Card, "price" | "days" | "per">) => c.price / (c.per ?? c.days)
/** Every Movingo is valid on SJ's trains here. On its other lines only Movingo Alla sträckor is (malardalstrafik.se, exceptions and restrictions). */
const SJ_ANY_MOVINGO = ["Barkarby", "Sundbyberg", "Bålsta", "Enköping", "Västerås", "Köping", "Arboga", "Örebro", "Örebro S", "Kumla", "Laxå"]
export const needsAllRoutes = (t: Train) => t.operator === "sj" && !SJ_ANY_MOVINGO.includes(t.from) && !SJ_ANY_MOVINGO.includes(t.to)
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
export const num = (n: number) => n.toLocaleString("sv-SE")
export const resor = (n: number) => (n === 1 ? "1 resa" : `${n} resor`)
/** Half, three quarters or all of a day's share of the card, at 20, 40 and 60 minutes. */
export const share = (minutes: number) => (minutes >= 60 ? 1 : minutes >= 40 ? 0.75 : 0.5)
/** What a daily commuter gets in a month: there and back, 21 days. `perTrip` is an average trip's share of the card's price per day. */
export const monthly = (perTrip: number, price: number) => Math.round((perTrip * (price / 30) * 42) / 10) * 10
/** How a route has run on the given days: how many trains paid, what a daily commuter got a month, and the rush-hour trains late most often. */
export function routeFacts(days: Train[][], price: number, weekend: (i: number) => boolean) {
  const all = days.flat()
  const paying = all.filter((t) => t.pays)
  const mean = paying.reduce((n, t) => n + share(t.delay), 0) / (all.length || 1)
  const trains = new Map<string, { time: string; to: string; dir: 0 | 1; runs: number; paying: number }>()
  for (const t of all) {
    if (weekend(t.day) || !(t.dep < 600 || (t.dep >= 870 && t.dep < 1170))) continue
    const key = `${t.dir}${t.time}`
    const x = trains.get(key) ?? { time: t.time, to: t.to, dir: t.dir, runs: 0, paying: 0 }
    x.runs++
    if (t.pays) x.paying++
    trains.set(key, x)
  }
  return {
    runs: all.length,
    paying: paying.length,
    typical: monthly(mean, price),
    worst: [...trains.values()].filter((x) => x.paying > 1 && x.runs >= 10).sort((x, y) => y.paying / y.runs - x.paying / x.runs || y.paying - x.paying).slice(0, 4),
  }
}
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
