import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { tick } from "./touch"

export interface WheelOption<T> {
  value: T
  label: string
  /** Gets a dot: there is something to find here. */
  marked?: boolean
}

/** Wheels side by side with one band across them, like setting an alarm. */
export function Wheels({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex">
      <div className="wheel-band absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-2xl bg-primary-soft" aria-hidden />
      {children}
    </div>
  )
}

/** Flick through the options, and the one in the middle is the answer. Tapping one brings it there. */
export function Wheel<T extends string | number>({ label, options, value, onChange }: { label: string; options: WheelOption<T>[]; value: T; onChange: (value: T) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useRef<number | null>(null)
  /** Gliding by itself to the value it was given, so the ones it passes are not the answer. */
  const gliding = useRef(false)
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  const row = () => (ref.current?.firstElementChild as HTMLElement).offsetHeight

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || shown.current === index) return
    const still = shown.current === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    shown.current = index
    gliding.current = !still
    el.scrollTo({ top: index * row(), behavior: still ? "instant" : "smooth" })
  }, [index])

  const follow = () => {
    const el = ref.current
    if (!el || gliding.current) return
    const now = Math.min(options.length - 1, Math.max(0, Math.round(el.scrollTop / row())))
    if (now === shown.current) return
    shown.current = now
    tick()
    onChange(options[now].value)
  }
  const settle = () => {
    if (gliding.current) ref.current?.scrollTo({ top: index * row(), behavior: "instant" })
    gliding.current = false
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = options[index + step]
    if (next) onChange(next.value)
  }

  return (
    <div
      ref={ref}
      onScroll={follow}
      onScrollEnd={settle}
      onPointerDown={() => (gliding.current = false)}
      onKeyDown={onKeyDown}
      tabIndex={0}
      role="spinbutton"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={options.length - 1}
      aria-valuenow={index}
      aria-valuetext={options[index]?.label}
      className="wheel relative flex-1 rounded-2xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {options.map((o, i) => (
        <div
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn("wheel-row flex cursor-pointer items-center justify-center gap-2 text-lead whitespace-nowrap tabular-nums select-none", i !== index && "text-muted-foreground")}
        >
          {o.label}
          <span className={cn("size-1.5 rounded-full", o.marked ? "bg-primary" : "bg-transparent")} aria-hidden />
        </div>
      ))}
    </div>
  )
}
