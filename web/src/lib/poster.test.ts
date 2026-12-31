import { describe, expect, test } from "bun:test"
import type { Train } from "@/features/days/trains"
import { nextRound, payouts, posterTrains } from "./poster"

const cal = { weekend: (i: number) => i % 7 > 4 }
/** One train on 28 days, late on the first `late` weekdays. */
function daily(time: string, late: number, more: Partial<Train> = {}): Train[] {
  let left = late
  return Array.from({ length: 28 }, (_, day) => {
    const pays = !cal.weekend(day) && left-- > 0
    return { day, time, dep: Number(time.slice(0, 2)) * 60 + Number(time.slice(3)), number: `Mälartåg ${time}`, from: "Stockholm", to: "Uppsala", operator: "malartag", pays, ...more } as Train
  })
}
const suggest = (...trains: Train[][]) => posterTrains(trains, "Uppsala", "evening", cal)

describe("posterTrains", () => {
  test("suggests the rush-hour train that is late most often", () => {
    const facts = suggest(daily("12:11", 9), daily("16:11", 1), daily("17:11", 4), daily("17:37", 3))
    expect(facts.suggested).toMatchObject({ time: "17:11", runs: 20, late: 4 })
    expect(facts.late).toBe(17)
  })

  test("suggests the usual time home when no train stands out", () => {
    expect(suggest(daily("16:11", 2), daily("16:59", 1)).suggested?.time).toBe("16:59")
  })

  test("the usual train is the one people take home, late or not", () => {
    expect(suggest(daily("16:11", 9), daily("16:59", 0)).usual?.time).toBe("16:59")
  })

  test("leaves out SJ trains that an ordinary Movingo isn't valid on, and the other direction", () => {
    const facts = suggest(daily("16:44", 5, { operator: "sj" }), daily("17:11", 0), daily("17:08", 6, { from: "Uppsala", to: "Stockholm" }))
    expect(facts.departures.map((d) => d.time)).toEqual(["17:11"])
    expect(facts.late).toBe(0)
  })

  test("counts a train whose minute moves as one, at its most common time", () => {
    const moving = daily("17:11", 4).map((t) => (t.day > 20 ? { ...t, time: "17:12", dep: 1032 } : t))
    expect(suggest(moving).departures).toMatchObject([{ time: "17:11", runs: 20, late: 4 }])
  })

  test("suggests nothing when no train runs in rush hour", () => {
    expect(suggest(daily("12:11", 9)).suggested).toBeUndefined()
  })
})

test("20, 40 and 60 minutes give half, three quarters and all of a trip", () => {
  expect(payouts(2560).map((p) => p.kr)).toEqual([43, 64, 85])
})

test("a poster made at New Year is for January", () => {
  expect(nextRound(new Date(2026, 11, 30))).toBe("2027-01")
})
