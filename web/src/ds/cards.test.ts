import { describe, expect, test } from "bun:test"
import { checkCardPrice, parseCardPrice } from "./cards"

describe("parseCardPrice", () => {
  test("reads the ways people write a price", () => {
    for (const s of ["2560", "2 560", "2\u00a0560 kr", "2560:-", "2560,00"]) expect(parseCardPrice(s)).toBe(2560)
  })
  test("turns down what can't be a whole card's price", () => {
    for (const s of ["", "abc", "25", "0", "-2560", "2560000"]) expect(parseCardPrice(s)).toBeNaN()
    expect(checkCardPrice("25")).not.toBeNull()
    expect(checkCardPrice("2560")).toBeNull()
  })
})
