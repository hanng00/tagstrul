import { flushSync } from "react-dom"

/** A light tap in the hand when something clicks into place. Phones that can't just don't. */
export function tick() {
  navigator.vibrate?.(8)
}

/** Runs a state change as one continuous move: shared parts travel, the rest cross-fades. */
export function withTransition(change: () => void) {
  if (!document.startViewTransition) return change()
  document.startViewTransition(() => flushSync(change))
}
