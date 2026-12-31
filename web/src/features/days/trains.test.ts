import { expect, test } from "bun:test"
import { COMMON_STATIONS, needsAllRoutes, STATIONS, type Train } from "./trains"

test("the common stations are real stations, and none is listed twice", () => {
  for (const s of COMMON_STATIONS) expect(STATIONS).toContain(s)
  expect(new Set(STATIONS).size).toBe(STATIONS.length)
})

test("SJ takes every Movingo west of Stockholm, and only Alla sträckor to Uppsala", () => {
  const t = (from: string, to: string, operator: string) => needsAllRoutes({ from, to, operator } as Train)
  expect(t("Enköping", "Stockholm", "sj")).toBe(false)
  expect(t("Uppsala", "Stockholm", "sj")).toBe(true)
  expect(t("Uppsala", "Stockholm", "malartag")).toBe(false)
})
