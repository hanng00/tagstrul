import { describe, expect, test } from "bun:test"
import { compensationAnswer, TIERS } from "./compensation"

describe("compensation", () => {
  test("example amounts are 50, 75 and 100 % of 2 560 / 30 kr", () => {
    expect(TIERS.map((t) => t.exampleKr)).toEqual([43, 64, 85])
  })
  test("the answer names the amounts from the same calculation", () => {
    expect(compensationAnswer).toContain("43, 64 eller 85 kr")
  })
})
