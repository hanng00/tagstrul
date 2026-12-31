import { createCalendar } from "@/features/days/calendar"
import { clock, ends, routeKey, type Train, type TrainSource } from "@/features/days/trains"

/**
 * Made-up trains for the day screens. Seeded, so a route always shows the same month.
 * Every departure is there, on time or not. "Today" is always Wednesday 30 December 2026.
 */
const NOW = new Date(2026, 11, 30, 18)
const REASONS = ["Signalfel", "Fordonsfel", "Växelfel", "Sen ankomst från en tidigare tur", "Personalbrist", "Kontaktledningsfel", "Obehöriga i spåret", undefined]
const UL = ["Knivsta", "Märsta", "Uppsala"]
const SJ_ROUTES = ["Stockholm+Västerås", "Enköping+Stockholm", "Bålsta+Stockholm"]
const TRIP = 38

const calendar = createCalendar(NOW)
const cache: Record<string, Train[][]> = {}

function random(key: string) {
  let s = [...key].reduce((x, c) => (x * 31 + c.charCodeAt(0)) | 0, 11)
  return () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0) >>> 0) / 4294967296
}

function operatorOf(key: string, n: number): Pick<Train, "operator"> & { label: string } {
  if (key.split("+").every((s) => UL.includes(s)) && n % 2 === 0) return { operator: "sl", label: "SL pendeltåg" }
  if (SJ_ROUTES.includes(key)) return { operator: "sj", label: "SJ Regional" }
  if (key === "Stockholm+Uppsala" && n % 4 === 3) return { operator: "sj", label: "SJ InterCity" }
  return { operator: "malartag", label: "Mälartåg" }
}

function make(key: string): Train[][] {
  const [home, away] = ends(key)
  const none = key === "Enköping+Uppsala"
  const next = random(key)
  type Raw = { dir: 0 | 1; dep: number; late: number; cancelled: boolean }
  const raw: Raw[][] = calendar.days.map((day) => {
    const list: Raw[] = []
    if (day.future || none) return list
    for (const dir of [0, 1] as const) {
      let bad = 0
      for (let dep = 360 + (dir ? 11 : 10); dep < 22 * 60; dep += 30) {
        const rush = day.weekday < 5 && (dir ? dep > 930 && dep < 1110 : dep < 540)
        const isBad = next() < (rush ? 0.13 : 0.045) && bad < 3
        const late = isBad ? 20 + Math.floor(next() ** 2 * 50) : next() < 0.75 ? 0 : 2 + Math.floor(next() * 13)
        const cancelled = isBad && next() < 0.3
        if (isBad) bad++
        list.push({ dir, dep, late: cancelled ? 0 : late, cancelled })
      }
    }
    return list
  })
  // A few days the flows count on: today's 16:41, yesterday's 17:11 and a cancelled train before that.
  const fix = (day: number, dep: number, late: number, cancelled = false) => {
    for (const t of raw[day]) {
      if (t.dir !== 1) continue
      if (t.dep === dep) Object.assign(t, { late, cancelled })
      else if (t.dep > 930 && t.dep < 1080 && Math.abs(t.dep - dep) < 61) Object.assign(t, { late: 3, cancelled: false })
    }
  }
  if (!none) {
    fix(calendar.today, 1001, 34)
    fix(calendar.today - 1, 1031, 62)
    fix(calendar.today - 2, 1001, 0, true)
    fix(0, 1031, 27)
  }
  return raw.map((list, day) =>
    list.map((t) => {
      const ran = t.cancelled ? list.find((o) => o.dir === t.dir && o.dep > t.dep && !o.cancelled) : undefined
      const n = Math.floor((t.dep - 360) / 30)
      const { operator, label } = operatorOf(key, n)
      return {
        ...t,
        id: `${key}|${day}|${t.dir}|${t.dep}`,
        route: key,
        day,
        from: t.dir ? away : home,
        to: t.dir ? home : away,
        time: clock(t.dep),
        plannedArrival: clock(t.dep + TRIP),
        arrival: clock(t.dep + TRIP + t.late),
        next: ran && { time: clock(ran.dep), arrival: clock(ran.dep + TRIP + ran.late) },
        delay: t.cancelled ? (ran ? ran.dep + ran.late - t.dep : 60) : t.late,
        pays: t.cancelled || t.late >= 20,
        operator,
        number: `${label} ${800 + n * 2 + t.dir}`,
        reason: REASONS[(n * 7 + day * 3 + t.dir) % REASONS.length],
      }
    }),
  )
}

export const sampleTrains: TrainSource = {
  now: NOW,
  trains: (a, b) => (cache[routeKey(a, b)] ??= make(routeKey(a, b))),
  // The archive starts on 26 November, so there are a few older days to look at.
  older: (a, b, day) => (day < -4 ? [] : sampleTrains.trains(a, b)[day + 14].map((t) => ({ ...t, day, id: t.id.replace(/\|\d+\|/, `|${day}|`) }))),
}
