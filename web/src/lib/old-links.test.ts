import { expect, test } from "bun:test"
import { newAddress } from "./old-links"

test("old addresses lead to the same thing in the new app", () => {
  expect(newAddress("/ny", "")).toBe("/")
  expect(newAddress("/ny/", "?utm_source=affisch&utm_term=uppsala-c")).toBe("/?utm_source=affisch&utm_term=uppsala-c")
  expect(newAddress("/app/claim/2026-12-29_817_740000005_740000001", "")).toBe("/?resa=2026-12-29_817_740000005_740000001")
  expect(newAddress("/login", "?fran=Uppsala+C&till=Stockholm+C")).toBe("/?fran=Uppsala+C&till=Stockholm+C")
  for (const path of ["/app", "/app/", "/app/pengar", "/login", "/onboarding"]) expect(newAddress(path, "")).toBe("/?logga-in=1")
})

test("the guides lead to the pages that took over", () => {
  expect(newAddress("/blogg", "")).toBe("/ersattning")
  expect(newAddress("/blogg/hur-mycket-ersattning-forsening/", "?utm_source=x")).toBe("/ersattning?utm_source=x")
  expect(newAddress("/blogg/vanligaste-forseningarna-malardalen", "")).toBe("/stracka")
})

test("everything else stays where it is", () => {
  for (const path of ["/", "/om", "/stracka/uppsala-c-till-stockholm-c/", "/admin", "/bloggen", "/apple", "/nyheter"]) expect(newAddress(path, "?utm_source=affisch")).toBeNull()
})
