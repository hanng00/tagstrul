import { afterEach, beforeEach, expect, test } from "bun:test"
import { createCalendar } from "./calendar"
import { createLiveBackend, legsOf } from "./live-backend"

const cal = createCalendar(new Date(2026, 11, 31, 10))
const route = { a: "Uppsala", b: "Stockholm" }
let calls: string[] = []
let routes: object[] = []
let refuse = ""
const realFetch = globalThis.fetch
beforeEach(() => {
  calls = []
  refuse = ""
  routes = [{ routeId: "r1", fromStation: "Uppsala C", toStation: "Stockholm C", departureTime: "07:40" }]
  globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} } as unknown as Storage
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    const call = `${init.method ?? "GET"} /${url.split("/").slice(url.startsWith("http") ? 4 : 1).join("/")}`
    if (init.method) calls.push(`${call} ${init.body ?? ""}`.trim())
    if (refuse && call.startsWith(refuse)) return Response.json({ error: "no" }, { status: 500 })
    if (init.method) return Response.json({ routeId: "new", cardId: "new", fromStation: "", toStation: "" })
    if (call.endsWith("/routes")) return Response.json(routes)
    return Response.json(call.endsWith("/profile") ? { firstName: "Kim", lastName: "Berg" } : [])
  }) as typeof fetch
})
afterEach(() => void (globalThis.fetch = realFetch))

const start = async () => {
  const unused = async () => { throw new Error("unused") }
  const backend = createLiveBackend({
    auth: { signIn: unused, verifyOtp: unused, confirmAccount: unused, signOut: unused }, push: { subscribe: unused, unsubscribe: unused },
    cal, known: new Map(), route, onSaved() {}, tipPath: "/ny",
  })
  await backend.load()
  return backend
}

test("opening the app saves nothing, and only what changed is sent", async () => {
  const b = await start()
  await b.save(b.kept(), {})
  expect(calls).toEqual([])
  const next = structuredClone(b.kept())
  next.commutes[0].hours = { 0: [6, 9], 1: [16, 18] }
  await b.save(next, {})
  expect(calls.map((c) => c.split(" ").slice(0, 2).join(" ").replace(/.*(PUT|POST) .*\/routes/, "$1 /routes"))).toEqual(["PUT /routes/r1", "POST /routes"])
})

test("a guessed commute isn't saved until they claim a trip on it", async () => {
  routes = []
  const b = await start()
  await b.save(b.kept(), {})
  expect(calls).toEqual([])
  await b.save(b.kept(), {}, true)
  expect(calls).toHaveLength(2)
})

test("a refused save leaves what is saved as it was", async () => {
  const b = await start()
  refuse = "POST"
  const next = structuredClone(b.kept())
  next.cards = [{ id: "x", ...route, days: 30, price: 2560, from: 5, number: "BWTF8E962" }]
  await expect(b.save(next, {})).rejects.toThrow()
  expect(b.kept().cards).toEqual([])
})

test("a commute is saved as one route per direction", () => {
  expect(legsOf([{ ...route, hours: { 0: [7, 9], 1: [16, 18] } }])).toEqual([
    { from: "Uppsala C", to: "Stockholm C", hours: [7, 9] },
    { from: "Stockholm C", to: "Uppsala C", hours: [16, 18] },
  ])
})
