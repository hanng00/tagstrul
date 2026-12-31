import { describe, expect, it } from "bun:test"
import { posterUrl } from "./poster-url"

describe("posterUrl", () => {
  it("links to the route page with all five tags", () => {
    expect(posterUrl({ from: "Stockholm C", to: "Uppsala C", round: "2027-01", version: "a", station: "Uppsala C" })).toBe(
      "https://tagstrul.se/stracka/stockholm-c-till-uppsala-c/?utm_source=affisch&utm_medium=qr&utm_campaign=2027-01&utm_content=a&utm_term=uppsala-c"
    )
  })

  it("writes stations without å, ä and ö", () => {
    const url = new URL(posterUrl({ from: "Västerås C", to: "Örebro C", round: "2027-01", version: "b", station: "Västerås C" }))
    expect(url.pathname).toBe("/stracka/vasteras-c-till-orebro-c/")
    expect(url.searchParams.get("utm_term")).toBe("vasteras-c")
  })

  it("refuses a print round that isn't a month", () => {
    expect(() => posterUrl({ from: "Stockholm C", to: "Uppsala C", round: "januari", version: "a", station: "Uppsala C" })).toThrow()
  })
})
