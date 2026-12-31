import type { CSSProperties } from "react"

const FIRST = 4
const LAST = 24

/** Rough hours as one span: drag either end. */
export function HoursSlider({ value: [from, to], label, onChange }: { value: [number, number]; label: string; onChange: (hours: [number, number]) => void }) {
  const at = (h: number) => `${((h - FIRST) / (LAST - FIRST)) * 100}%`
  const input = (value: number, name: string, move: (h: number) => void) => (
    <input type="range" min={FIRST} max={LAST} step={1} value={value} aria-label={`${label}, ${name}`} aria-valuetext={`klockan ${value}`} onChange={(e) => move(Number(e.target.value))} />
  )
  return (
    <div className="t-span" style={{ "--from": at(from), "--to": at(to) } as CSSProperties}>
      <div>
        <i />
        {input(from, "från", (h) => onChange([Math.min(h, to - 1), to]))}
        {input(to, "till", (h) => onChange([from, Math.max(h, from + 1)]))}
      </div>
      <p aria-hidden="true">
        {[4, 8, 12, 16, 20, 24].map((h) => (
          <span key={h}>{h}</span>
        ))}
      </p>
    </div>
  )
}
