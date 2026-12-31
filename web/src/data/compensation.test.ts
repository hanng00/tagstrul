import { describe, expect, test } from "bun:test"
import { TIERS } from "./compensation"

describe("compensation", () => {
  test("example amounts are 50, 75 and 100 % of 2 560 / 30 kr", () => {
    expect(TIERS.map((t) => t.exampleKr)).toEqual([43, 64, 85])
  })
})
