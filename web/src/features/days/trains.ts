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
  days: number
  price: number
  /** First valid day, as a calendar index. */
  from: number
  number: string
}

export const STATIONS = ["Arlanda", "Bålsta", "Enköping", "Eskilstuna", "Knivsta", "Märsta", "Nyköping", "Sala", "Stockholm", "Södertälje", "Uppsala", "Västerås", "Örebro"]

/** 30-day prices we know. Anything else starts from the most common card. */
export const CARD_PRICES: Record<string, number> = { "Stockholm+Uppsala": 2560, "Stockholm+Västerås": 3300 }
export const cardPrice = (a: string, b: string) => CARD_PRICES[routeKey(a, b)] ?? 2560

export const PAYER = { malartag: "Mälardalstrafik", sj: "SJ", sl: "UL" } as const

export const routeKey = (a: string, b: string) => [a, b].sort().join("+")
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
