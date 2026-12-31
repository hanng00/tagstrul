import { describe, expect, test } from "bun:test"
import { sampleTrains } from "@/stories/fixtures/dayTrains"
import { createCalendar } from "./calendar"
import { covers } from "./lines"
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
    expect(v.ticketsFor(s.look)).toEqual([])
    expect(v.monthMost()).toBeGreaterThan(0)
  })
  test("their own route has the ticket and can be claimed", () => {
    const own = see(start())
    expect(own.locked).toBe(false)
    expect(own.ticketsFor(own.shown[0]).map((c) => c.number)).toEqual(["BWTF8E962"])
    expect(own.left.filter((t) => t.day > 0).every(own.covered)).toBe(true)
  })
})

describe("a card that starts in the middle of the month", () => {
  const from = cal.fromIso("2026-12-11")!
  const s = { ...start(), sent: {}, paid: {} }
  s.cards = [{ ...s.cards[0], from }]
  const v = see(s)
  test("only its own days can be claimed", () => {
    expect(v.left.length).toBeGreaterThan(0)
    expect(v.left.every((t) => t.day >= from)).toBe(true)
    const early = v.lateOn(cal.fromIso("2026-12-04")!)[0] ?? v.monthDays.filter((i) => i > 0 && i < from).flatMap(v.lateOn)[0]
    expect(v.worth(early)).toBe(true)
    expect(v.claimable(early)).toBe(false)
    expect(v.checks(early).filter((c) => c.ok === false).map((c) => c.id)).toEqual(["day"])
    expect(v.cardNote(early.day, early.route)).toBe("Ditt kort började gälla 11 december.")
  })
  test("a commute on another line isn't covered by it, and one on the way is", () => {
    const w = see({ ...s, commutes: [...s.commutes, { a: "Enköping", b: "Stockholm", hours: s.commutes[0].hours }] })
    expect(w.locked).toBe(false)
    expect(w.left.every((t) => t.route === "Stockholm+Uppsala")).toBe(true)
    expect(w.cardsOn("Knivsta+Stockholm")).toHaveLength(1)
    expect(w.cardsOn("Enköping+Stockholm")).toHaveLength(0)
  })
  test("with a card before it, each day is claimed with its own, and the ticket shows the selected day's first", () => {
    const old = { ...s.cards[0], id: "old", from: from - 30, price: 1280 }
    const both = { ...s, cards: [old, s.cards[0]] }
    const w = see({ ...both, sel: from - 7 })
    expect(w.left.some((t) => t.day < from)).toBe(true)
    expect(w.dayPrice(from - 1)).toBeCloseTo(w.dayPrice(from) / 2)
    expect(w.tickets().cards.map((c) => c.id)).toEqual(["old", "sample"])
    expect(see({ ...both, sel: from }).tickets().cards.map((c) => c.id)).toEqual(["sample", "old"])
    expect(see({ ...s, sel: from - 7 }).tickets()).toMatchObject({ own: false, cards: [{ id: "sample" }] })
  })
  test("without a card yet, every late train can be picked", () => {
    const w = see({ ...s, cards: [] })
    expect(w.left.some((t) => t.day < from)).toBe(true)
    expect(w.checks(w.left[0]).map((c) => c.ok)).toEqual([true, null, null, true])
  })
})

test("a card by way of Stockholm covers both lines", () => {
  expect(covers({ a: "Uppsala", b: "Enköping" }, { a: "Stockholm", b: "Uppsala" })).toBe(true)
  expect(covers({ a: "Uppsala", b: "Enköping" }, { a: "Bålsta", b: "Stockholm" })).toBe(true)
  expect(covers({ a: "Uppsala", b: "Enköping" }, { a: "Stockholm", b: "Västerås" })).toBe(false)
})

test("days past the claim window have trains to see, but nothing to claim", () => {
  const s = { ...start(), sel: cal.fromIso("2026-11-27")! }
  const v = see(s)
  expect(v.month.name).toBe("November")
  expect(v.onDay(s.sel).length).toBeGreaterThan(0)
  expect(v.onDay(s.sel).some(v.claimable)).toBe(false)
  expect(v.bestDay(v.month)).toBe(cal.fromIso("2026-11-30")!)
})
