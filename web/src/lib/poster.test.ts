import { describe, expect, it } from "bun:test"
import type { DepartureStat, PairStats } from "@/types"
import { MALARTAG_STATIONS } from "@/data/malartag-stations"
import { stationToSlug } from "@/data/popular-routes"
import { nextRound, payouts, pickDeparture } from "./poster"
import { slugToStation } from "./station-slug"

const stats = (back: DepartureStat[]) => ({ departures: { out: [], back } }) as unknown as PairStats

describe("pickDeparture", () => {
  it("leads with the rush-hour Mälartåg that is late most often", () => {
    const picked = pickDeparture(
      stats([
        { time: "12:11", runs: 20, paying: 9, operator: "malartag" },
        { time: "16:44", runs: 19, paying: 5, operator: "sj" },
        { time: "17:11", runs: 20, paying: 4, operator: "malartag" },
        { time: "17:37", runs: 30, paying: 3, operator: "malartag" },
      ]),
      "back"
    )
    expect(picked?.time).toBe("17:11")
  })

  it("takes the usual time home when no train stands out", () => {
    const picked = pickDeparture(stats([
      { time: "16:11", runs: 30, paying: 3, operator: "malartag" },
      { time: "16:59", runs: 20, paying: 1, operator: "malartag" },
    ]), "back")
    expect(picked?.time).toBe("16:59")
  })

  it("uses every train while the backend doesn't say who runs them", () => {
    expect(pickDeparture(stats([{ time: "16:44", runs: 19, paying: 5 }]), "back")?.time).toBe("16:44")
  })

  it("uses SJ's trains on a line Mälartåg doesn't run, never one Movingo isn't valid on", () => {
    const picked = pickDeparture(stats([
      { time: "16:15", runs: 30, paying: 2, operator: "sj" },
      { time: "17:00", runs: 20, paying: 9, operator: "unknown" },
    ]), "back")
    expect(picked?.time).toBe("16:15")
  })

  it("is empty when no train runs in rush hour", () => {
    expect(pickDeparture(stats([{ time: "12:11", runs: 20, paying: 9 }]), "back")).toBeUndefined()
  })
})

it("pays half, three quarters and all of a trip", () => {
  expect(payouts(2610).map((p) => p.kr)).toEqual([44, 65, 87])
})

it("dates a poster made at New Year to January", () => {
  expect(nextRound(new Date(2026, 11, 30))).toBe("2027-01")
})

it("finds every Mälartåg station again from its address", () => {
  for (const name of MALARTAG_STATIONS) expect(slugToStation(stationToSlug(name))).toBe(name)
})
