/** Keeps the tipped wagons from lining up in columns. */
const SPREAD = [0.2, 0.7, 0.45, 0.9]

/**
 * One wagon per departure, the late ones off the rails: "4 av 20" as something you see from
 * across a platform. The wagon is the logo's. Which wagons tip is decoration, not dates.
 */
export function WagonTally({ runs, late }: { runs: number; late: number }) {
  const perRow = runs > 20 ? Math.ceil(runs / 2) : 10
  const rows = Array.from({ length: Math.ceil(runs / perRow) }, (_, r) => Math.min(perRow, runs - r * perRow))
  const tipped = new Set(Array.from({ length: late }, (_, i) => Math.floor(((i + SPREAD[i % 4]) * runs) / late)))
  return (
    <div role="img" aria-label={`${late} av ${runs} avgångar`}>
      {rows.map((count, r) => (
        <div key={r} className="flex border-b-[3px] border-foreground/25" style={{ marginTop: r ? 14 : 0 }}>
          {Array.from({ length: count }, (_, i) => (
            <Wagon key={i} width={698 / perRow} tipped={tipped.has(r * perRow + i)} />
          ))}
        </div>
      ))}
    </div>
  )
}

function Wagon({ width, tipped }: { width: number; tipped: boolean }) {
  return (
    <svg width={width} viewBox="0 0 26 18" className="block overflow-visible" style={{ marginBottom: tipped ? 0 : -1 }}>
      <g transform={tipped ? "rotate(-24 13 12) translate(0 -1)" : undefined} className={tipped ? "text-destructive" : "text-foreground/30"}>
        <rect x="4" y="4" width="18" height="10" rx="2" fill={tipped ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" />
        <path d="M9 4v10M17 4v10" stroke={tipped ? "#fff" : "currentColor"} strokeWidth="1.2" />
        <circle cx="8" cy="16" r="1.8" fill="currentColor" />
        <circle cx="18" cy="16" r="1.8" fill="currentColor" />
      </g>
    </svg>
  )
}
