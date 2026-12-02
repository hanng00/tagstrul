import type { Claim, Delay, MovingoCard, Profile, Route, TripLog } from "@/types"
import type { Tip } from "@/screens/tips"
import { tripLog } from "../fixtures/tripFixtures"
import { profile as sampleProfile, scenarios, type ScenarioId } from "../fixtures/fixtures"

/**
 * The fake backend behind every story. Each story starts from a fresh copy of a scenario,
 * and the MSW handlers read and write it, so claiming a trip, adding a card or hiding a trip
 * changes what the real screens show next, the way the app does.
 */
/** Tips aren't stored by the real backend yet; only Bjud in follows them. */
export type { Tip }

export const sampleTips: Tip[] = [
  { tipId: "t1", name: "Sara", sentAt: "2026-10-14", stage: "paid", claimedKr: 170, paidKr: 170 },
  { tipId: "t2", name: "Johan", sentAt: "2026-11-03", stage: "paid", claimedKr: 240, paidKr: 240 },
  { tipId: "t3", name: "Elin", sentAt: "2026-11-28", stage: "claimed", claimedKr: 85 },
  { tipId: "t4", name: "Amir", sentAt: "2026-12-01", stage: "opened" },
]

export interface Db {
  delays: Delay[]
  claims: Claim[]
  routes: Route[]
  cards: MovingoCard[]
  profile: Profile
  /** The trip log behind Resor and Dina tåg. Picking a trip changes which one is "mine". */
  trips: TripLog
}

export interface DbOverrides {
  scenario?: ScenarioId
  delays?: Delay[]
  claims?: Claim[]
  routes?: Route[]
  cards?: MovingoCard[]
  profile?: Partial<Profile>
}

let current: Db = build({})

export function build({ scenario = "inbox", ...o }: DbOverrides): Db {
  const s = scenarios[scenario]
  return structuredClone({
    delays: o.delays ?? s.delays,
    claims: o.claims ?? s.claims,
    routes: o.routes ?? s.routes,
    cards: o.cards ?? s.cards,
    profile: { ...sampleProfile, ...o.profile },
    trips: tripLog,
  })
}

const listeners = new Set<(db: Db) => void>()

export function resetDb(o: DbOverrides) {
  current = build(o)
  return current
}

export const db = () => current

/** Runs `fn` after every write to the fake backend. Returns the unsubscribe. */
export function onDbChange(fn: (db: Db) => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export function notifyDbChange() {
  for (const fn of listeners) fn(current)
}

export function isoDay(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}
