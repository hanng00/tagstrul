import { useEffect, useRef } from "react"
import { formatKr } from "./format"

const MS = 500

/** An amount that counts to its new value, so the user sees their tap turn into money. */
export function RollingKr({ kr, approx }: { kr: number; approx?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(kr)
  const prefix = approx ? "ca " : ""

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const from = shown.current
    const still = from === kr || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const start = performance.now()
    let frame = 0
    const draw = (now: number) => {
      const t = still ? 1 : Math.min(1, Math.max(0, (now - start) / MS))
      shown.current = Math.round(from + (kr - from) * (1 - (1 - t) ** 4))
      el.textContent = prefix + formatKr(shown.current)
      if (t < 1) frame = requestAnimationFrame(draw)
    }
    draw(start)
    return () => cancelAnimationFrame(frame)
  }, [kr, prefix])

  return (
    <>
      <span ref={ref} aria-hidden />
      <span className="sr-only" aria-live="polite">
        {prefix + formatKr(kr)}
      </span>
    </>
  )
}
