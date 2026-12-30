import type { DepartureStat, PairStats } from "@/types"

/** "a" leads with one train, "b" leads with the money. Goes out as utm_content. */
export type PosterVersion = "a" | "b"

/** Rush hour, by which end of the commute the poster hangs at. */
const RUSH = {
  out: { from: "06:00", to: "09:00", typical: "07:30" },
  back: { from: "15:30", to: "18:30", typical: "17:00" },
}

/** From this share and count, "4 av 20" is worth printing. Below it, it argues against us. */
const NOTABLE = { share: 0.15, paying: 3 }

export const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
export const isNotable = (d: DepartureStat) => d.paying >= NOTABLE.paying && d.paying / d.runs >= NOTABLE.share

/**
 * The trains a poster can name: ones Movingo is valid on, once the backend says who runs
 * what. Mälartåg's own first; on lines SJ runs (Västerås, Enköping) SJ's. When two trains
 * share a minute, the one that runs most.
 */
export function posterDepartures(stats: PairStats, direction: "out" | "back"): DepartureStat[] {
  const all = stats.departures[direction].filter((d) => d.runs >= 10)
  const malartag = all.filter((d) => d.operator === "malartag")
  const usable = malartag.length ? malartag : all.some((d) => d.operator) ? all.filter((d) => d.operator === "sj") : all
  const byTime = new Map<string, DepartureStat>()
  for (const d of usable) {
    const other = byTime.get(d.time)
    if (!other || d.runs > other.runs) byTime.set(d.time, d)
  }
  return [...byTime.values()]
}

/**
 * The departure the poster leads with: the rush-hour train that is late most often, if one
 * stands out, else the one closest to when most people travel.
 */
export function pickDeparture(stats: PairStats, direction: "out" | "back"): DepartureStat | undefined {
  const { from, to, typical } = RUSH[direction]
  const off = (d: DepartureStat) => Math.abs(minutes(d.time) - minutes(typical))
  const rush = posterDepartures(stats, direction).filter((d) => d.time >= from && d.time <= to)
  const notable = rush.filter(isNotable).sort((a, b) => b.paying / b.runs - a.paying / a.runs || off(a) - off(b))
  return notable[0] ?? rush.sort((a, b) => off(a) - off(b))[0]
}

/**
 * Movingo 30 dagar, adult, from 12 January 2027:
 * https://www.malardalstrafik.se/en/news/new-fares-from-12-january-2027/
 * Only routes the page names. Elsewhere the price is typed in, or the poster says "halva resan".
 */
const CARD_PRICES: [string, string, number][] = [
  ["Uppsala C", "Stockholm C", 2610],
  ["Eskilstuna C", "Stockholm C", 3570],
  ["Nyköping C", "Stockholm C", 3320],
  ["Västerås C", "Stockholm C", 3370],
  ["Eskilstuna C", "Västerås C", 1570],
]

export function knownCardPrice(from: string, to: string): number | undefined {
  return CARD_PRICES.find(([a, b]) => (a === from && b === to) || (a === to && b === from))?.[2]
}

/** What 20, 40 and 60 minutes pay on a 30-day card, in whole kr. */
export function payouts(cardPrice: number) {
  return [
    { minutes: 20, kr: Math.round((cardPrice / 30) * 0.5) },
    { minutes: 40, kr: Math.round((cardPrice / 30) * 0.75) },
    { minutes: 60, kr: Math.round(cardPrice / 30) },
  ]
}

/** "Uppsala C" → "Uppsala", the way people say it. */
export const shortStation = (name: string) => name.replace(/ C$/, "")

/** The month a poster made today most likely goes up. */
export function nextRound(today: Date): string {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}
