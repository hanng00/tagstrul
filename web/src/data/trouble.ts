import lateDepartures from "./late-departures.json"

/**
 * Late trains between two stations, for the design: trains 20+ min late or cancelled,
 * 30 Nov–29 Dec 2026, from /public/route-stats. late-departures.json holds "16:44x5" (that
 * departure, five times) per direction; a pair with no direct train is missing.
 */
const LATE = lateDepartures as Record<string, Record<string, string>>

export const STATIONS = ["Stockholm C", "Uppsala C", "Knivsta", "Märsta", "Arlanda C", "Sala", "Bålsta", "Enköping", "Västerås C", "Köping", "Örebro C", "Strängnäs", "Eskilstuna C"]

/** Roughly when someone travels, as the hour it starts: nobody takes exactly the 17:36, they go "16–18". */
export const WINDOW_HOURS = 2
export const FIRST_HOUR = 5
export const LAST_HOUR = 22
export const MORNING = 7
export const AFTERNOON = 16

export const inWindow = (t: { time: string }, hour: number) => {
  const h = Number(t.time.slice(0, 2))
  return h >= hour && h < hour + WINDOW_HOURS
}

/** The last 30 days, oldest first. Yesterday is 29 Dec 2026, where the data ends. */
export const YESTERDAY = "2026-12-29"
export const DATES = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 10, 30 + i)).toISOString().slice(0, 10))

/** The 30-day card's price where we know it, to start from. The user can always change it. */
export const cardPrice = (from: string, to: string) => ([from, to].sort().join() === "Stockholm C,Uppsala C" ? 2560 : undefined)

export interface LateTrain {
  id: string
  /** YYYY-MM-DD */
  date: string
  time: string
  /** Null when cancelled. */
  minutes: number | null
  /** How much of the trip's price it pays back. */
  share: number
}

/**
 * Every late train on the route, newest first, or null when no train goes
 * all the way. The departures and how many times each was late are real. Which day, and how
 * late, is made up: the endpoint doesn't say yet.
 */
export function lateTrains(from: string, to: string): LateTrain[] | null {
  const pair = LATE[from]?.[to]
  if (pair === undefined) return null
  const trains = pair
    .split(" ")
    .filter(Boolean)
    .map((s) => ({ time: s.slice(0, 5), times: Number(s.slice(6)) }))
    .flatMap(({ time, times }) => {
      const seed = Number(time.replace(":", ""))
      return Array.from({ length: times }, (_, i): LateTrain => {
        const daysAgo = (seed * 7 + i * 11) % 30
        const date = new Date(Date.UTC(2026, 11, 29 - daysAgo)).toISOString().slice(0, 10)
        const minutes = [24, 44, null, 31, 27, 62, 22, 38][(seed + i * 3) % 8]
        return { id: `${date} ${time}`, date, time, minutes, share: minutes === null || minutes >= 60 ? 1 : minutes >= 40 ? 0.75 : 0.5 }
      })
    })
  return trains.sort((a, b) => b.id.localeCompare(a.id))
}
