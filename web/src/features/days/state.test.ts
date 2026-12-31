import { describe, expect, test } from "bun:test"
import { sampleTrains } from "@/stories/fixtures/dayTrains"
import { createCalendar } from "./calendar"
import { returning, view } from "./state"

const cal = createCalendar(sampleTrains.now)
const start = () => returning(sampleTrains)
const see = (s: ReturnType<typeof start>) => view(sampleTrains, cal, s)

test("months go back to the first trains we have, each starting on its own weekday", () => {
  const months = cal.months(cal.fromIso("2026-11-26")!)
  expect(months.map((m) => [m.name, m.days, m.offset, cal.iso(m.first)])).toEqual([
    ["November", 30, 6, "2026-11-01"],
    ["December", 31, 1, "2026-12-01"],
  ])
  expect(createCalendar(new Date(2027, 0, 5)).months(10).map((m) => m.name)).toEqual(["December 2026", "Januari"])
})

describe("looking at a route without a card", () => {
  const s = { ...start(), look: { a: "Enköping", b: "Stockholm" } }
  const v = see(s)
  test("shows its trains, but nothing on it is covered or left to claim", () => {
    const late = v.monthDays.flatMap(v.lateOn)
    expect(late.length).toBeGreaterThan(0)
    expect(late.every((t) => t.route === "Enköping+Stockholm" && !v.covered(t))).toBe(true)
    expect(v.left).toEqual([])
    expect(v.ticketFor(s.look)).toBeUndefined()
    expect(v.monthMost()).toBeGreaterThan(0)
  })
  test("their own route has the ticket and can be claimed", () => {
    const own = see(start())
    expect(own.locked).toBe(false)
    expect(own.ticketFor(own.shown[0])?.number).toBe("BWTF8E962")
    expect(own.left.filter((t) => t.day > 0).every(own.covered)).toBe(true)
  })
})

test("days past the claim window have trains to see, but nothing to claim", () => {
  const s = { ...start(), sel: cal.fromIso("2026-11-27")! }
  const v = see(s)
  expect(v.month.name).toBe("November")
  expect(v.onDay(s.sel).length).toBeGreaterThan(0)
  expect(v.onDay(s.sel).some(v.claimable)).toBe(false)
  expect(v.bestDay(v.month)).toBe(cal.fromIso("2026-11-30")!)
})
