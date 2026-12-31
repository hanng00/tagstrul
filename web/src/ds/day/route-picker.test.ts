import { expect, test } from "bun:test"
import { STATIONS } from "@/features/days/trains"
import { searchStations } from "./route-picker"

test("finds a station without its dots, the ones starting with it first", () => {
  expect(searchStations(STATIONS, "ore")).toEqual(["Örebro", "Örebro S"])
  expect(searchStations(STATIONS, "ko")[0]).toBe("Kolbäck")
  expect(searchStations(STATIONS, " SÖDER")).toEqual(["Södertälje Syd"])
  expect(searchStations(STATIONS, "köping").slice(0, 2)).toEqual(["Köping", "Enköping"])
  expect(searchStations(STATIONS, "xyz")).toEqual([])
})
