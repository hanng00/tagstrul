import { useEffect, useEffectEvent, useState } from "react"
import { createBackStack, type Shown } from "./back-stack"
import type { DaysApi } from "./use-days"

/** Not in TypeScript's own list yet. */
declare const CloseWatcher: new () => { onclose: (() => void) | null; destroy(): void }

/** Makes the browser's and the phone's back button go to the screen before, as the back links do. */
export function useBackButton(api: DaysApi, leaveThanks: () => void) {
  const { s, live } = api
  const shown: Shown = s.screen === "days" && s.peek ? "peek" : s.screen === "thanks" && s.thanks != null ? "paid" : s.screen

  const goBack = useEffectEvent((from: Shown, to: Shown) => {
    if (from === "peek") return api.leavePeek()
    if (from === "paid") return leaveThanks()
    const screen = to === "peek" ? "days" : to === "paid" ? "thanks" : to
    if (from === "email" || from === "who" || from === "card") return api.stepBack(screen)
    api.go(screen, true)
  })

  // Storybook shows several apps on one page, which would all share its history.
  const [stack] = useState(() => (live ? createBackStack(window.history) : null))

  useEffect(() => {
    if (!stack) return
    const moved = () => stack.moved((from, to) => goBack(from, to))
    window.addEventListener("popstate", moved)
    return () => window.removeEventListener("popstate", moved)
  }, [stack])

  useEffect(() => stack?.show(shown, { back: s.back, signedIn: s.signedIn }), [stack, shown, s.back, s.signedIn])

  // Chrome can skip history entries added before the first tap, so right after a notification back could
  // still close the app. A CloseWatcher gets that press instead.
  const [first] = useState(shown)
  const untouched = !!stack && first !== "days" && shown === first
  useEffect(() => {
    if (!untouched || !("CloseWatcher" in window)) return
    const watcher = new CloseWatcher()
    watcher.onclose = () => window.history.back()
    return () => watcher.destroy()
  }, [untouched])
}
