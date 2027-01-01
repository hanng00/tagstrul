import { api } from "@/lib/api"
import type { DayTrain } from "@/types"
import type { Calendar } from "./calendar"
import { ends, FIRST_TRAINS, fullName, minutesOf, routeKey, type Route, type Train, type TrainSource } from "./trains"

export const trainId = (key: string, day: number, dir: 0 | 1, train: string, time: string) => `${key}|${day}|${dir}|${train}|${time}`

/** The times can be this old: the backend and the browser each keep them for five minutes. */
const MAX_AGE = 10
/** Nobody reported some arrivals. After this many minutes we stop waiting for them. */
const GIVE_UP = 12 * 60

/** `sinceMidnight` is how many minutes ago train day `day` began. Without it the day is long gone. */
export function toTrain(key: string, day: number, t: DayTrain, sinceMidnight = Infinity): Train {
  const [home, away] = ends(key)
  // We always ask from the first end, so "back" leads to it.
  const dir = t.dir === "back" ? 1 : 0
  const planned = minutesOf(t.arr) + (t.arr < t.dep ? 24 * 60 : 0)
  const overdue = sinceMidnight - planned
  const waiting = !t.final && overdue < GIVE_UP
  // Trafikverket often has no new time for a train that stands still. Then the clock says how late it is.
  const late = waiting ? Math.max(t.late, overdue - MAX_AGE) : t.late
  return {
    id: trainId(key, day, dir, t.train, t.dep),
    route: key,
    day,
    dir,
    dep: minutesOf(t.dep),
    from: dir ? away : home,
    to: dir ? home : away,
    time: t.dep,
    plannedArrival: t.arr,
    arrival: t.arrived ?? t.arr,
    late: t.cancelled ? 0 : late,
    cancelled: t.cancelled,
    next: t.next && { time: t.next.dep, arrival: t.next.arrived, ...(t.next.final === false && { waiting: true }) },
    delay: late,
    pays: t.pays,
    ...(waiting && { waiting }),
    operator: t.operator === "unknown" ? "sj" : t.operator,
    number: `${t.product ?? "Tåg"} ${t.train}`,
    reason: t.reason,
  }
}

type Status = "loading" | "done" | "failed"

/** Real trains, fetched a week at a time for the routes on screen. */
export function createLiveTrains(cal: Calendar, now: Date, known: Map<string, Train>): TrainSource {
  const days = new Map<string, Train[][]>()
  const older = new Map<string, Train[]>()
  const status = new Map<string, Status>()
  const firstWeek = Math.floor((cal.fromIso(FIRST_TRAINS) ?? 0) / 7)
  const listeners = new Set<() => void>()
  let version = 0
  const changed = () => {
    version++
    listeners.forEach((fn) => fn())
  }
  const list = (key: string) => {
    let l = days.get(key)
    if (!l) days.set(key, (l = cal.days.map(() => [])))
    return l
  }
  const weekKey = (key: string, w: number) => `${key}#${w}`

  async function fetchWeek(key: string, w: number, again = false) {
    if (!again) status.set(weekKey(key, w), "loading")
    const [home, away] = ends(key)
    const ask = () => api.getTrains(fullName(home), fullName(away), cal.iso(w * 7), cal.iso(w * 7 + 6))
    try {
      // The first look at a rarely used route can time out, and then work.
      const res = await ask().catch(ask)
      const l = [...list(key)]
      for (const d of res.days) {
        const i = cal.fromIso(d.date)
        // A Movingo card isn't valid on trains whose operator we don't know.
        if (i == null) continue
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i - cal.today).getTime()
        const since = Math.floor((Date.now() - midnight) / 60_000)
        const trains = d.trains.filter((t) => t.operator !== "unknown").map((t) => toTrain(key, i, t, since))
        // A late train they may have picked stays, also if Trafikverket takes it away.
        const gone = (l[i] ?? []).filter((o) => o.pays && !trains.some((t) => t.id === o.id))
        if (i < 0) older.set(`${key}|${i}`, trains)
        else if (l[i]) l[i] = [...trains, ...gone].sort((p, q) => p.dep - q.dep)
      }
      days.set(key, l)
      status.set(weekKey(key, w), "done")
    } catch {
      // The times from last time are still good enough.
      if (again) return
      status.set(weekKey(key, w), "failed")
    }
    changed()
  }

  const load = (routes: Route[], weeks = Array.from({ length: cal.weeks }, (_, i) => cal.weeks - 1 - i)) => {
    let started = false
    for (const key of new Set(routes.filter((r) => r.a !== r.b).map((r) => routeKey(r.a, r.b)))) {
      for (const w of weeks) {
        if (w < firstWeek || status.has(weekKey(key, w))) continue
        started = true
        void fetchWeek(key, w)
      }
    }
    if (started) changed()
  }

  return {
    now,
    trains: (a, b) => list(routeKey(a, b)),
    older: (a, b, day) => older.get(`${routeKey(a, b)}|${day}`) ?? [],
    live: {
      load,
      // Not asked for yet counts as loading: it's asked for right after the screen is drawn.
      loading: (r, day) => r.a !== r.b && cal.weekOf(day) >= firstWeek && (status.get(weekKey(routeKey(r.a, r.b), cal.weekOf(day))) ?? "loading") === "loading",
      failed: (r, day) => status.get(weekKey(routeKey(r.a, r.b), cal.weekOf(day))) === "failed",
      retry() {
        for (const [k, st] of status) {
          if (st !== "failed") continue
          const [key, w] = k.split("#")
          void fetchWeek(key, Number(w))
        }
        changed()
      },
      refresh() {
        const week = cal.weekOf(cal.today)
        for (const [k, st] of status) {
          const [key, w] = k.split("#")
          if (st === "done" && Number(w) === week) void fetchWeek(key, week, true)
        }
      },
      known: (id) => known.get(id),
      subscribe(fn) {
        listeners.add(fn)
        return () => listeners.delete(fn)
      },
      version: () => version,
    },
  }
}
