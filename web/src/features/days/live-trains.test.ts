import { afterEach, describe, expect, test } from "bun:test"
import { sampleTrains } from "@/stories/fixtures/dayTrains"
import type { DayTrain } from "@/types"
import { createCalendar } from "./calendar"
import { createLiveTrains, toTrain } from "./live-trains"
import { returning, view } from "./state"
import type { Train } from "./trains"

const KEY = "Enköping+Stockholm"
const at = (h: number, m: number) => h * 60 + m
/** Enköping 1 January 2027, as the backend had it at 14:30. */
const train = (over: Partial<DayTrain>): DayTrain => ({ train: "168", dir: "out", dep: "13:03", arr: "13:44", arrived: "13:44", late: 0, cancelled: false, final: false, pays: false, operator: "sj", ...over })
const cancelled = train({ train: "169", dir: "back", dep: "13:15", arr: "13:55", arrived: undefined, late: 120, cancelled: true, next: { dep: "15:15", arrived: "15:55" } })

describe("a train that hasn't arrived", () => {
  test("is as late as the clock says when Trafikverket has no new time", () => {
    expect(toTrain(KEY, 30, train({}), at(14, 30))).toMatchObject({ waiting: true, delay: 36, late: 36, pays: false })
  })
  test("goes by Trafikverket's time when that is later", () => {
    expect(toTrain(KEY, 30, train({ late: 50 }), at(13, 20))).toMatchObject({ waiting: true, delay: 50 })
  })
  test("isn't late before it should be there", () => {
    expect(toTrain(KEY, 30, train({}), at(13, 30))).toMatchObject({ waiting: true, delay: 0 })
    expect(toTrain(KEY, 30, train({ dep: "23:40", arr: "00:20" }), at(23, 50))).toMatchObject({ delay: 0 })
  })
  test("is left alone once it arrived, or when nobody reported it", () => {
    expect(toTrain(KEY, 30, train({ final: true, late: 3 }), at(18, 0))).toMatchObject({ delay: 3 })
    expect(toTrain(KEY, 30, train({ final: true }), at(18, 0)).waiting).toBeUndefined()
    const old = toTrain(KEY, 8, train({}))
    expect([old.waiting, old.delay]).toEqual([undefined, 0])
  })
})

describe("today, seen while the trains are still out", () => {
  const cal = createCalendar(new Date(2027, 0, 1, 14, 30))
  const day = (i: number, t: DayTrain, since?: number) => toTrain(KEY, i, t, since)
  const late4 = day(cal.fromIso("2026-12-04")!, train({ dep: "07:03", arr: "07:44", arrived: "08:06", late: 22, final: true, pays: true }))
  const see = (today: Train[], sel = cal.today) => {
    const source = { now: new Date(2027, 0, 1, 14, 30), trains: () => cal.days.map((d) => (d.i === cal.today ? today : d.i === late4.day ? [late4] : [])) }
    const base = returning(sampleTrains)
    const s = { ...base, sel, sent: {}, paid: {}, picks: [], skipped: {}, commutes: [{ a: "Enköping", b: "Stockholm", hours: { 0: [7, 9], 1: [13, 18] } as Record<0 | 1, [number, number]> }], cards: [{ ...base.cards[0], a: "Enköping", b: "Stockholm", from: 0, days: 90 }] }
    return view(source, cal, s)
  }
  const waiting = day(cal.today, cancelled, at(14, 30))

  test("a cancelled train shows what it gives, but can't be claimed yet", () => {
    const v = see([waiting])
    expect(v.waits(waiting)).toBe(true)
    expect(v.claimable(waiting)).toBe(false)
    expect(v.left.map((t) => t.day)).toEqual([late4.day])
    expect(v.checks(waiting)[0]).toEqual({ id: "late", ok: null })
  })
  test("a cancelled train the backend has settled can be claimed before the next one is in", () => {
    const sure = day(cal.today, { ...cancelled, late: 240, final: true, pays: true, next: { dep: "17:15", arrived: "17:55", final: false } }, at(14, 30))
    expect(sure).toMatchObject({ pays: true, delay: 240, next: { time: "17:15", waiting: true } })
    expect(sure.waiting).toBeUndefined()
    expect(see([sure]).claimable(sure)).toBe(true)
  })
  test("the app opens on today when its trains are late", () => {
    expect(see([waiting]).openOn()).toBe(cal.today)
  })
  test("it stays in this month when the only money is in the last one, and says where that is", () => {
    const v = see([])
    expect(v.openOn()).toBe(cal.today)
    expect(v.elsewhere()).toMatchObject({ day: late4.day, month: "december" })
    expect(see([], late4.day).elsewhere()).toBeNull()
  })
})

const realFetch = globalThis.fetch
afterEach(() => void (globalThis.fetch = realFetch))

test("refreshing brings new times without going back to loading, and keeps the old ones when it fails", async () => {
  const now = new Date()
  const cal = createCalendar(now)
  let answer = train({ dep: "00:00", arr: "00:01" })
  let down = false
  globalThis.fetch = (async () => (down ? new Response("", { status: 500 }) : Response.json({ stations: ["", ""], days: [{ date: cal.iso(cal.today), trains: [answer] }] }))) as unknown as typeof fetch
  const { trains, live } = createLiveTrains(cal, now, new Map())
  const next = () => new Promise<void>((done) => { const stop = live!.subscribe(() => { stop(); done() }) })
  const route = { a: "Enköping", b: "Stockholm" }
  live!.load([route], [cal.weekOf(cal.today)])
  await next()
  answer = { ...answer, final: true, late: 45, pays: true }
  live!.refresh()
  expect(live!.loading(route, cal.today)).toBe(false)
  await next()
  expect(trains("Enköping", "Stockholm")[cal.today][0]).toMatchObject({ pays: true, delay: 45 })
  down = true
  live!.refresh()
  await new Promise((r) => setTimeout(r, 20))
  expect(live!.failed(route, cal.today)).toBe(false)
  expect(trains("Enköping", "Stockholm")[cal.today]).toHaveLength(1)
})
