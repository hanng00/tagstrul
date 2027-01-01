import { describe, expect, test } from "bun:test"
import { createBackStack, nextTrail, type Shown } from "./back-stack"

/** A browser's history that, like the real one, moves a moment after it's asked to. */
function browser() {
  const entries: unknown[] = [{ idx: 0 }]
  let at = 0
  let asked = 0
  const backs: string[] = []
  const history = {
    get state() {
      return entries[at] as never
    },
    go: (n = 0) => void (asked += n),
    pushState: (s: unknown) => void entries.splice(++at, Infinity, s),
    replaceState: (s: unknown) => void (entries[at] = s),
  }
  const stack = createBackStack(history)
  const moved = () =>
    stack.moved((from, to) => {
      backs.push(`${from}>${to}`)
      stack.show(to, { back: true })
    })
  const settle = () => {
    while (asked) {
      at += asked
      asked = 0
      moved()
    }
  }
  return {
    stack, backs, settle, entries,
    at: () => at,
    press: (n: number) => {
      at += n
      moved()
      settle()
    },
  }
}

describe("back button", () => {
  test("goes back through the screens one at a time, and then leaves", () => {
    const b = browser()
    for (const x of ["days", "profile", "cardDetails"] as Shown[]) b.stack.show(x)
    expect(b.at()).toBe(2)
    b.press(-1)
    b.press(-1)
    expect(b.backs).toEqual(["cardDetails>profile", "profile>days"])
    expect(b.at()).toBe(0)
  })

  test("a back link in the app uses up the entry too", () => {
    const b = browser()
    b.stack.show("all")
    b.stack.show("days", { back: true })
    b.settle()
    expect(b.at()).toBe(0)
    expect(b.backs).toEqual([])
  })

  test("never leads back into a claim that's sent", () => {
    const b = browser()
    for (const x of ["email", "who", "card", "done"] as Shown[]) b.stack.show(x, { signedIn: x !== "email" })
    b.settle()
    expect(b.at()).toBe(1)
    b.press(-1)
    expect(b.backs).toEqual(["done>days"])
  })

  test("a screen shown while the browser is still moving gets its entry", () => {
    const b = browser()
    for (const x of ["profile", "cardDetails", "days", "who"] as Shown[]) b.stack.show(x)
    b.settle()
    expect(b.at()).toBe(1)
    b.press(-1)
    expect(b.backs).toEqual(["who>days"])
  })

  test("opened from a notification, the days are under the question", () => {
    const b = browser()
    b.stack.show("ask")
    expect(b.at()).toBe(1)
    b.press(-1)
    expect(b.backs).toEqual(["ask>days"])
  })

  test("forward is undone, and the router's state is kept", () => {
    const b = browser()
    b.stack.show("all")
    expect(b.entries[1]).toMatchObject({ idx: 0, depth: 1 })
    b.press(-1)
    b.press(1)
    expect(b.at()).toBe(0)
    expect(b.backs).toEqual(["all>days"])
  })
})

test("the trail skips signing in once signed in, and forms once saved", () => {
  expect(nextTrail(["days", "email"], "who", { signedIn: true })).toEqual(["days", "who"])
  expect(nextTrail(["days", "nextCard"], "who")).toEqual(["days", "who"])
  expect(nextTrail(["days", "profile", "cardDetails", "nextCard"], "cardDetails", { back: true })).toEqual(["days", "profile", "cardDetails"])
  expect(nextTrail(["days", "done"], "commute")).toEqual(["days", "done", "commute"])
})
