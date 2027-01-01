import type { Screen } from "./state"

/** What's on the screen, as the back button sees it. "peek" is another route's month, "paid" the thanks once money has come. */
export type Shown = Screen | "peek" | "paid"

/** Starts over from the days: what led here is finished, so there's nothing to go back into. */
const FROM_DAYS: Shown[] = ["ask", "done", "paid"]
/** Forms that only lead on once they're saved. */
const SAVED: Shown[] = ["card", "nextCard", "commute"]

/** The screens under `next` when it's shown, the days always at the bottom. `back`: it came from a back link. */
export function nextTrail(trail: Shown[], next: Shown, { back = false, signedIn = false } = {}): Shown[] {
  if (next === "days") return ["days"]
  if (trail.at(-1) === next) return trail
  if (FROM_DAYS.includes(next)) return ["days", next]
  const at = trail.indexOf(next)
  if (at >= 0) return trail.slice(0, at + 1)
  const under = back ? trail.slice(0, -1) : trail
  return [...under.filter((x) => !SAVED.includes(x) && !(signedIn && (x === "email" || x === "login"))), next]
}

type Entries = Pick<History, "state" | "go" | "pushState" | "replaceState">

/**
 * Gives every screen its own entry in the browser's history, so back goes to the screen before
 * instead of leaving. The address stays the same: each entry only holds how deep it is.
 */
export function createBackStack(history: Entries) {
  let trail: Shown[] = ["days"]
  /** We asked the browser to move, and it hasn't yet. */
  let moving = false
  const depth = (): number => history.state?.depth ?? 0

  const sync = () => {
    if (moving) return
    const want = trail.length - 1
    if (depth() > want) {
      moving = true
      return history.go(want - depth())
    }
    // The router keeps its own things in the state too.
    for (let d = depth(); d < want; d++) history.pushState({ ...history.state, depth: d + 1, shown: trail[d + 1] }, "")
    if (want && history.state.shown !== trail[want]) history.replaceState({ ...history.state, shown: trail[want] }, "")
  }

  return {
    show(next: Shown, how?: { back?: boolean; signedIn?: boolean }) {
      trail = nextTrail(trail, next, how)
      sync()
    },
    /** The browser has moved: on our word, or because they pressed back. */
    moved(onBack: (from: Shown, to: Shown) => void) {
      const ours = moving
      moving = false
      if (!ours && depth() < trail.length - 1) {
        const from = trail.at(-1)!
        trail = trail.slice(0, depth() + 1)
        onBack(from, trail.at(-1)!)
      }
      // Forward leads into forms that may be sent already, so it's undone.
      sync()
    },
  }
}
