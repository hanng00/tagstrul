import { useEffect, useRef, useState } from "react"

/** A number that counts from what it shows now to its new value. */
export function useCount(value: number) {
  const [shown, setShown] = useState(value)
  const now = useRef(value)
  useEffect(() => {
    const from = now.current
    if (from === value) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const start = performance.now()
    let frame = 0
    const tick = (t: number) => {
      const p = still ? 1 : Math.min(1, Math.max(0, (t - start) / 450))
      now.current = Math.round(from + (value - from) * (1 - (1 - p) ** 3))
      setShown(now.current)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return shown
}
