import { useLayoutEffect, useRef, type KeyboardEvent } from "react"
import { cn } from "@/lib/utils"
import { tick } from "./touch"

/** Pixels per hour, and how many bars an hour holds. */
const HOUR = 48
const BARS = 4

/**
 * Browse the day's trouble: drag the day under the window in the middle, and what it holds
 * follows. One bar per quarter, taller the more trains were late then.
 */
export function DayRoller({
  times,
  hour,
  onHour,
  first,
  last,
  span,
  title,
  note,
}: {
  /** "HH:MM" of every late train, all day. */
  times: string[]
  /** The hour the window starts at. */
  hour: number
  onHour: (hour: number) => void
  first: number
  last: number
  /** How many hours the window holds. */
  span: number
  title: string
  note: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useRef<number | null>(null)
  /** Gliding by itself to the hour it was given, so the hours it passes are not the answer. */
  const gliding = useRef(false)
  const count = new Map<number, number>()
  for (const t of times) {
    const quarter = (Number(t.slice(0, 2)) - first) * BARS + Math.floor(Number(t.slice(3)) / (60 / BARS))
    count.set(quarter, (count.get(quarter) ?? 0) + 1)
  }
  const most = Math.max(1, ...count.values())
  const side = `calc(50% - ${(span * HOUR) / 2}px)`
  const allHours = Array.from({ length: last + span - first }, (_, i) => first + i)

  // Moved from outside (the trip was turned around): glide there. The finger's own moves already match.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || shown.current === hour) return
    const still = shown.current === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    shown.current = hour
    gliding.current = !still
    el.scrollTo({ left: (hour - first) * HOUR, behavior: still ? "instant" : "smooth" })
  }, [hour, first])

  const follow = () => {
    const el = ref.current
    if (!el || gliding.current) return
    const now = Math.min(last, Math.max(first, first + Math.round(el.scrollLeft / HOUR)))
    if (now === shown.current) return
    shown.current = now
    tick()
    onHour(now)
  }
  const settle = () => {
    if (gliding.current) ref.current?.scrollTo({ left: (hour - first) * HOUR, behavior: "instant" })
    gliding.current = false
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    onHour(Math.min(last, Math.max(first, hour + step)))
  }

  return (
    <div>
      <p className="text-center text-display tabular-nums">{title}</p>
      <p className="mt-1 text-center text-body text-muted-foreground tabular-nums">{note}</p>
      <div className="relative -mx-6 mt-5">
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 rounded-2xl bg-primary-soft" style={{ width: span * HOUR }} aria-hidden />
        <div
          ref={ref}
          onScroll={follow}
          onScrollEnd={settle}
          onPointerDown={() => (gliding.current = false)}
          onKeyDown={onKeyDown}
          tabIndex={0}
          role="slider"
          aria-label="Ungefär när du åker"
          aria-valuemin={first}
          aria-valuemax={last}
          aria-valuenow={hour}
          aria-valuetext={`${title}, ${note}`}
          className="day-roller relative overflow-x-auto rounded-2xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          style={{ scrollPaddingInline: side }}
        >
          <div className="flex w-max" style={{ paddingInline: side }}>
            {allHours.map((h, i) => (
              <div key={h} className="shrink-0 pt-3 pb-2" style={{ width: HOUR, scrollSnapAlign: h <= last ? "start" : "none" }}>
                <div className="flex h-16 items-end justify-around px-0.5">
                  {Array.from({ length: BARS }, (_, q) => {
                    const n = count.get(i * BARS + q) ?? 0
                    const on = h >= hour && h < hour + span
                    return (
                      <span
                        key={q}
                        className={cn("w-1.5 rounded-full transition-colors duration-200", n === 0 ? "bg-foreground/10" : on ? "bg-primary" : "bg-foreground/25")}
                        style={{ height: n === 0 ? 6 : `${20 + (n / most) * 80}%` }}
                      />
                    )
                  })}
                </div>
                <p className={cn("mt-2 text-left text-body tabular-nums transition-colors", h >= hour && h < hour + span ? "font-bold" : "text-muted-foreground")} aria-hidden>
                  <span className="pl-1">{h}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
