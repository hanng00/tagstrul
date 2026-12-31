import { describe, expect, test } from "bun:test"
import type { Claim, Delay, MovingoCard } from "@/types"
import { accountFrom, commutesOf, hoursOf, type Saved } from "./account"
import { createCalendar } from "./calendar"
import { liveStart, readLink } from "./live-start"
import { toTrain } from "./live-trains"
import { perDay, type Route } from "./trains"

const cal = createCalendar(new Date(2026, 11, 31, 10))
const route = { a: "Uppsala", b: "Stockholm" }
const leg = (routeId: string, fromStation: string, toStation: string, departureTime: string, hours?: [number, number]) => ({ routeId, fromStation, toStation, departureTime, hours })
const card: MovingoCard = { cardId: "c1", movingoId: "BWTF8E962", cardType: "movingo-30", price: 2560, purchaseDate: "2026-12-19", expiryDate: "2027-01-17" }
const delay = (over: Partial<Delay> = {}): Delay => ({
  delayId: "2026-12-29_817_740000005_740000001", fromStation: "Uppsala C", toStation: "Stockholm C", date: "2026-12-29", scheduledDeparture: "07:40", actualDeparture: "07:41",
  delayMinutes: 26, cancelled: false, claimable: true, claimed: false, dismissed: false, estimatedCompensation: 43, claimDeadline: "2027-01-28", operator: "malartag", ...over,
})
const claim = (over: Partial<Claim> = {}): Claim => ({
  claimId: "k1", delayId: "2026-12-29_817_740000005_740000001", fromStation: "Uppsala C", toStation: "Stockholm C", date: "2026-12-29", scheduledDeparture: "07:40",
  delayMinutes: 26, estimatedCompensation: 43, status: "submitted", submittedAt: "2026-12-30T08:00:00Z", ...over,
})
const account = (over: Partial<Saved> = {}, asked?: string) => accountFrom({ profile: {}, routes: [], cards: [], claims: [], delays: [], ...over }, cal, { route, asked })

describe("commutes saved by the old screens", () => {
  test("an exact time becomes rough hours", () => {
    expect(hoursOf(leg("r", "a", "b", "07:40"), [1, 2])).toEqual([7, 9])
    expect(hoursOf(leg("r", "a", "b", "16:41"), [1, 2])).toEqual([16, 18])
    expect(hoursOf(leg("r", "a", "b", "07:40", [6, 10]), [1, 2])).toEqual([6, 10])
  })
  test("both directions are one commute, and dir 1 leads to its first station", () => {
    expect(commutesOf([leg("1", "Uppsala C", "Stockholm C", "07:40"), leg("2", "Stockholm C", "Uppsala C", "16:41")])).toEqual([{ ...route, hours: { 0: [7, 9], 1: [16, 18] } }])
    expect(commutesOf([leg("2", "Stockholm C", "Uppsala C", "16:41"), leg("1", "Uppsala C", "Stockholm C", "07:40")])).toEqual([{ ...route, hours: { 0: [7, 9], 1: [16, 18] } }])
  })
  test("several times the same way become one span", () => {
    expect(commutesOf([leg("1", "Uppsala C", "Stockholm C", "07:40"), leg("2", "Uppsala C", "Stockholm C", "09:10")])[0].hours).toEqual({ 0: [7, 10] })
  })
})

describe("the account", () => {
  test("a claimed trip is the same train as in the day's list", () => {
    const a = account({ claims: [claim()], delays: [delay({ claimed: true })] })
    const listed = toTrain("Stockholm+Uppsala", cal.fromIso("2026-12-29")!, { train: "817", dir: "out", dep: "07:40", arr: "08:18", arrived: "08:44", late: 26, cancelled: false, final: true, pays: true, operator: "malartag" })
    expect(Object.keys(a.sent)).toEqual([listed.id])
    expect(a.trains.get(listed.id)).toMatchObject({ from: "Uppsala", to: "Stockholm", dir: listed.dir, operator: "malartag" })
    expect(a.amounts[listed.id]).toBe(43)
    expect(a.known).toBe(true)
  })
  test("answers about the money are kept", () => {
    const paid = account({ claims: [claim({ status: "approved", actualCompensation: 40 })] })
    expect(Object.values(paid.paid)).toEqual([40])
    expect(Object.values(account({ claims: [claim({ status: "rejected" })] }).denied)).toEqual([true])
  })
  test("only trips they said they were on are picked. The inbox's own suggestions are not", () => {
    expect(account({ delays: [delay()] }).saved).toEqual({})
    expect(Object.values(account({ delays: [delay({ ridden: true })] }).saved)).toEqual([delay().delayId])
    expect(Object.keys(account({ delays: [delay({ ridden: true, dismissed: true })] }).skipped)).toHaveLength(1)
  })
  test("a notification's trip is found, unless it's claimed already", () => {
    expect(account({ delays: [delay()] }, delay().delayId).asked).toContain("|817|07:40")
    expect(account({ delays: [delay({ claimed: true })], claims: [claim()] }, delay().delayId).asked).toBeNull()
  })
  test("an old card without a route follows the commute, with the divisor of its first day", () => {
    const [c] = account({ cards: [{ ...card, priceConfirmed: false }], routes: [leg("1", "Enköping", "Stockholm C", "07:40")] }).cards
    expect(c).toMatchObject({ a: "Enköping", b: "Stockholm", days: 30, per: 30, guessed: true })
    const [year] = account({ cards: [{ ...card, cardType: "movingo-year", price: 26400, purchaseDate: "2026-01-02", expiryDate: "2027-01-01" }] }).cards
    expect(perDay(year)).toBe(100)
  })
  test("no commute saved: a guess, marked as one", () => {
    expect(account({ cards: [card] })).toMatchObject({ assumed: true, known: true })
    expect(account().known).toBe(false)
  })
})

describe("links", () => {
  const read = (q: string) => readLink(new URLSearchParams(q), cal)
  test("a tip opens on its train", () => {
    expect(read("fran=Stockholm C&till=Uppsala C&dag=2026-12-29&tid=17:11")).toMatchObject({ entry: "tip", route, tip: { time: "17:11", to: "Uppsala" } })
  })
  test("a route in the link is shown to someone who travels another one", () => {
    const link = read("fran=Enköping&till=Stockholm C")
    const mine = (r: Route) => ({ ...account(), known: true, commutes: [{ ...r, hours: {} }] })
    const source = { now: new Date(2026, 11, 31, 10), trains: () => [] }
    expect(liveStart(link, mine({ a: "Uppsala", b: "Stockholm" }), source, cal).look).toEqual({ a: "Enköping", b: "Stockholm" })
    expect(liveStart(link, mine({ a: "Stockholm", b: "Enköping" }), source, cal).look).toBeNull()
    expect(liveStart(read(""), mine({ a: "Uppsala", b: "Stockholm" }), source, cal).look).toBeNull()
  })
  test("a login link opens the login, but not for someone signed in", () => {
    const source = { now: new Date(2026, 11, 31, 10), trains: () => [] }
    expect(liveStart(read("logga-in=1"), null, source, cal).screen).toBe("login")
    expect(liveStart(read("logga-in=1"), account(), source, cal).screen).toBe("days")
  })
  test("a poster, and anything odd, starts from the ordinary page", () => {
    expect(read("utm_source=affisch&fran=Enköping&till=Stockholm C")).toMatchObject({ entry: "poster", route: { a: "Enköping", b: "Stockholm" }, tip: null })
    expect(read("fran=Nowhere&till=Uppsala C&dag=2020-01-01&tid=x")).toMatchObject({ entry: "google", route, tip: null })
  })
})
