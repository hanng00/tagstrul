import type { Calendar } from "@/features/days/calendar"
import { CARD_PRICES, minutesOf, needsAllRoutes, routeKey, share, type Train } from "@/features/days/trains"

/** "a" leads with one train, "b" with the money, "c" asks if you took the train. Goes out as utm_content. */
export type PosterVersion = "a" | "b" | "c"

export interface PosterTrain {
  /** "17:11" */
  time: string
  /** Weekdays it was in the timetable. */
  runs: number
  /** Of those, how many gave money back. */
  late: number
}

/** Rush hour in minutes after midnight, and when most people travel: to work, and home. */
const RUSH = { morning: [360, 540, 450], evening: [930, 1110, 1020] } as const
export type Rush = keyof typeof RUSH

/** A train stands out from three late days and one in seven. */
const standsOut = (t: PosterTrain) => t.late >= 3 && t.late / t.runs >= 0.15

/**
 * What the poster says about the trains to one station: the departures it can name, the one
 * it suggests, and how many trains gave money back in all. Only trains any Movingo on the
 * route is valid on, so nobody scans it for a train their card doesn't cover. `usual` is the one
 * closest to when most people travel, late or not.
 */
export function posterTrains(days: Train[][], to: string, rush: Rush, cal: Pick<Calendar, "weekend">) {
  const [from, until, typical] = RUSH[rush]
  const trains = days.flat().filter((t) => t.to === to && !needsAllRoutes(t))
  // By number, since a train leaves 07:39 one day and 07:40 the next. It goes by its most common time.
  const byNumber = new Map<string, { times: Map<string, number>; runs: number; late: number }>()
  for (const t of trains) {
    if (cal.weekend(t.day) || t.dep < from || t.dep > until) continue
    const x = byNumber.get(t.number) ?? { times: new Map(), runs: 0, late: 0 }
    x.times.set(t.time, (x.times.get(t.time) ?? 0) + 1)
    x.runs++
    if (t.pays) x.late++
    byNumber.set(t.number, x)
  }
  const departures = [...byNumber.values()]
    // One that left on fewer than half the weekdays is not a train people know.
    .filter((t) => t.runs >= 12)
    .map(({ times, runs, late }) => {
      const time = [...times].sort((a, b) => b[1] - a[1])[0][0]
      return { time, dep: minutesOf(time), runs, late }
    })
    .sort((a, b) => a.dep - b.dep)
  const off = (t: { dep: number }) => Math.abs(t.dep - typical)
  const usual = [...departures].sort((a, b) => off(a) - off(b))[0]
  const suggested =
    departures.filter(standsOut).sort((a, b) => b.late / b.runs - a.late / a.runs || off(a) - off(b))[0] ?? usual
  return { departures: departures as PosterTrain[], suggested: suggested as PosterTrain | undefined, usual: usual as PosterTrain | undefined, late: trains.filter((t) => t.pays).length }
}

/** The card's price, where we know it. The same as the app shows after the scan. */
export const knownPrice = (a: string, b: string): number | undefined => CARD_PRICES[routeKey(a, b)]

/** What 20, 40 and 60 minutes give on a 30-day card, in whole kronor. */
export const payouts = (price: number) => [20, 40, 60].map((minutes) => ({ minutes, kr: Math.round((price / 30) * share(minutes)) }))

/** The month a poster made today most likely goes up. */
export function nextRound(today: Date): string {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}
