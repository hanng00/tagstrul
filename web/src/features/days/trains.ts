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
  next?: { time: string; arrival: string }
  /** How late you got there: the train's delay, or for a cancelled train the next one that ran. */
  delay: number
  /** Late enough for money back. */
  pays: boolean
  operator: "malartag" | "sj" | "sl"
  /** "Mälartåg 834" */
  number: string
  reason?: string
}

export interface TrainSource {
  now: Date
  /** Every departure both ways, one list per day of the calendar. */
  trains(a: string, b: string): Train[][]
  /** Trains that come over the network. A source without these has everything from the start. */
  live?: {
    load(routes: Route[]): void
    loading(r: Route, day: number): boolean
    failed(r: Route, day: number): boolean
    retry(): void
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
}

/** Stations a Movingo card reaches, by the name the backend knows them by. */
const FULL_NAMES = [
  "Arboga", "Arlanda C", "Bålsta", "Enköping", "Eskilstuna C", "Flemingsberg", "Flen", "Gnesta", "Gävle C", "Hallsberg", "Heby", "Hälleforsnäs",
  "Katrineholm C", "Knivsta", "Kolbäck", "Kolmården", "Kungsör", "Kvicksund", "Köping", "Linköping C", "Läggesta", "Morgongåva", "Märsta",
  "Norrköping C", "Nykvarn", "Nyköping C", "Ransta", "Sala", "Skyttorp", "Stockholm C", "Storvreta", "Strängnäs", "Södertälje Syd", "Tierp",
  "Uppsala C", "Vagnhärad", "Vattholma", "Vingåker", "Västerås C", "Örbyhus", "Örebro C",
]
const fullNames = new Map<string, string>()

/** "Stockholm C" is shown as Stockholm. */
export function shortName(full: string) {
  const short = full.replace(/ C$/, "")
  if (!fullNames.has(short)) fullNames.set(short, full)
  return short
}
export const STATIONS = FULL_NAMES.map(shortName)
export const fullName = (short: string) => fullNames.get(short) ?? short

/** 30-day prices we know. Anything else starts from the most common card. */
export const CARD_PRICES: Record<string, number> = { "Stockholm+Uppsala": 2560, "Stockholm+Västerås": 3300 }
export const cardPrice = (a: string, b: string) => CARD_PRICES[routeKey(a, b)] ?? 2560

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
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
export const num = (n: number) => n.toLocaleString("sv-SE")
export const resor = (n: number) => (n === 1 ? "1 resa" : `${n} resor`)
/** Half, three quarters or all of a day's share of the card, at 20, 40 and 60 minutes. */
export const share = (minutes: number) => (minutes >= 60 ? 1 : minutes >= 40 ? 0.75 : 0.5)
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
