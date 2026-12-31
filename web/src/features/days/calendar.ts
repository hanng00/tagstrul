const WEEKDAYS = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"]
const MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"]
/** A claim has to be made within this many days. */
const CLAIM_DAYS = 30

export interface CalendarDay {
  i: number
  date: number
  /** 0 is Monday. */
  weekday: number
  future: boolean
}

export type Calendar = ReturnType<typeof createCalendar>

/** The days someone can still claim for, as whole weeks from Monday to Sunday. A day is its place in the list. */
export function createCalendar(now: Date) {
  const at = (from: Date, n: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + n, 12)
  const oldest = at(now, -CLAIM_DAYS)
  const start = at(oldest, -((oldest.getDay() + 6) % 7))
  const index = (d: Date) => Math.round((at(d, 0).getTime() - start.getTime()) / 864e5)
  const today = index(now)
  const weeks = Math.floor(today / 7) + 1
  const dateAt = (i: number) => at(start, i)
  const days: CalendarDay[] = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = dateAt(i)
    return { i, date: d.getDate(), weekday: (d.getDay() + 6) % 7, future: i > today }
  })
  const date = (i: number) => `${dateAt(i).getDate()} ${MONTHS[dateAt(i).getMonth()]}`
  const name = (i: number) => `${WEEKDAYS[(dateAt(i).getDay() + 6) % 7]} ${date(i)}`
  return {
    today,
    weeks,
    days,
    date,
    name,
    near: (i: number) => (i === today ? "Idag" : i === today - 1 ? "Igår" : name(i)),
    weekOf: (i: number) => Math.floor(i / 7),
    weekName: (w: number) => (w === weeks - 1 ? "Den här veckan" : w === weeks - 2 ? "Förra veckan" : `Från ${date(w * 7)}`),
    weekend: (i: number) => (dateAt(i).getDay() + 6) % 7 > 4,
    /** Days left to claim for day i. */
    daysLeft: (i: number) => i - (today - CLAIM_DAYS),
    iso: (i: number) => {
      const d = dateAt(i)
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-")
    },
    fromIso: (v: string) => {
      const [y, m, d] = v.split("-").map(Number)
      return y && m && d ? index(new Date(y, m - 1, d)) : null
    },
  }
}
