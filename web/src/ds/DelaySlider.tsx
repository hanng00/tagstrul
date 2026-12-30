import { useState } from "react"
import { RollingKr } from "./RollingKr"
import { tick } from "./touch"

const MAX = 75
const TRAIN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1f5d45" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.800-2.200 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/></svg>')}")`

/** Drag the train later and later, and see what each delay pays. `tiers` in rising order. */
export function DelaySlider({ tiers }: { tiers: { from: number; kr: number }[] }) {
  const [minutes, setMinutes] = useState(27)
  const krAt = (m: number) => tiers.filter((t) => m >= t.from).at(-1)?.kr ?? 0
  const kr = krAt(minutes)
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <p className="text-display text-primary tabular-nums">
          <RollingKr kr={kr} />
        </p>
        <p className="pb-1 text-lead tabular-nums">{minutes} min</p>
      </div>
      <input
        type="range"
        aria-label="Minuter sent"
        min={0}
        max={MAX}
        value={minutes}
        onChange={(e) => {
          const next = Number(e.target.value)
          if (krAt(next) !== kr) tick()
          setMinutes(next)
        }}
        className="delay-slider mt-5"
        // The filled rail ends under the middle of the train, which stays inside the rail.
        style={{ "--train": TRAIN, "--at": `calc(1.375rem + (100% - 2.75rem) * ${minutes / MAX})` } as React.CSSProperties}
      />
      <p className="mt-3 text-body text-muted-foreground">{kr ? "tillbaka för den resan" : `Pengar från ${tiers[0].from} minuter`}</p>
    </div>
  )
}
