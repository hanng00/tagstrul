import { cn } from "@/lib/utils"

/** Where the stations are, longitude and latitude. Only the ones the map draws. */
const STATIONS: Record<string, [number, number]> = {
  "Stockholm C": [18.058, 59.33],
  "Uppsala C": [17.646, 59.858],
  Knivsta: [17.79, 59.726],
  "Arlanda C": [17.93, 59.65],
  Märsta: [17.855, 59.62],
  Bålsta: [17.53, 59.57],
  Enköping: [17.077, 59.636],
  "Västerås C": [16.546, 59.61],
  Köping: [15.993, 59.512],
  Arboga: [15.838, 59.394],
  "Örebro C": [15.21, 59.27],
  Hallsberg: [15.11, 59.067],
  Sala: [16.6, 59.92],
  "Eskilstuna C": [16.51, 59.37],
  Strängnäs: [17.03, 59.377],
  "Södertälje Syd": [17.65, 59.163],
}

/** Mälartåg's lines, station by station. */
const LINES: string[][] = [
  ["Uppsala C", "Knivsta", "Arlanda C", "Märsta", "Stockholm C"],
  ["Stockholm C", "Bålsta", "Enköping", "Västerås C", "Köping", "Arboga", "Örebro C", "Hallsberg"],
  ["Stockholm C", "Södertälje Syd", "Strängnäs", "Eskilstuna C", "Arboga"],
  ["Uppsala C", "Sala", "Västerås C"],
]

/** The names on the map. The rest are dots. */
const LABELS: Record<string, "left" | "right" | "below" | "above"> = {
  "Stockholm C": "below",
  "Uppsala C": "above",
  "Västerås C": "above",
  "Örebro C": "left",
  "Eskilstuna C": "below",
  Enköping: "above",
}

const W = 380
const H = 190
const project = ([lon, lat]: [number, number]) => [40 + (lon - 14.95) * 0.509 * 196, (59.97 - lat) * 196] as const
const pt = (s: string) => project(STATIONS[s])
const d = (stations: string[]) => stations.map((s, i) => `${i ? "L" : "M"}${pt(s)[0].toFixed(1)} ${pt(s)[1].toFixed(1)}`).join(" ")

/** The stations between `from` and `to` along the first line that has both, in order. */
function pathBetween(from: string, to: string) {
  for (const line of LINES) {
    const a = line.indexOf(from)
    const b = line.indexOf(to)
    if (a >= 0 && b >= 0) return a < b ? line.slice(a, b + 1) : line.slice(b, a + 1).reverse()
  }
  return null
}

/** Mälaren, roughly: enough to place the lines, not to navigate by. */
const LAKE = [
  [16.05, 59.47], [16.4, 59.5], [16.75, 59.53], [17.05, 59.55], [17.35, 59.52], [17.62, 59.47],
  [17.78, 59.38], [17.6, 59.33], [17.3, 59.36], [17.0, 59.42], [16.7, 59.4], [16.35, 59.42], [16.1, 59.42],
] as [number, number][]
const lake = LAKE.map((p, i) => `${i ? "L" : "M"}${project(p)[0].toFixed(1)} ${project(p)[1].toFixed(1)}`).join(" ") + " Z"

/**
 * Mälardalen's train lines, drawn plainly, with one route lit up from `from` to `to`. A
 * picture of where the app works, and of the route a page is talking about.
 */
export function LineMap({ from, to }: { from?: string; to?: string }) {
  const lit = from && to ? pathBetween(from, to) : null
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={lit ? `Karta: ${from} till ${to}` : "Karta över Mälartågens linjer"} className="block h-auto w-full">
      <path d={lake} className="fill-primary-soft" />
      <text x={project([16.95, 59.47])[0]} y={project([16.95, 59.47])[1]} className="fill-primary/50 text-[9px] font-semibold tracking-[0.2em] uppercase">
        Mälaren
      </text>
      {LINES.map((line) => (
        <path key={line.join()} d={d(line)} className="fill-none stroke-border" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {lit && (
        <path key={lit.join()} d={d(lit)} pathLength={1} className="line-draw fill-none stroke-primary" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {Object.keys(STATIONS).map((s) => {
        const [x, y] = pt(s)
        const on = lit?.includes(s)
        const end = s === from || s === to
        const label = LABELS[s] ?? (end ? "above" : undefined)
        return (
          <g key={s}>
            <circle cx={x} cy={y} r={end ? 4.5 : 2.5} className={cn(end ? "fill-primary" : on ? "fill-card stroke-primary" : "fill-card stroke-muted-foreground/40")} strokeWidth={1.5} />
            {label && (
              <text
                x={x + (label === "right" ? 7 : label === "left" ? -7 : 0)}
                y={y + (label === "above" ? -8 : label === "below" ? 14 : 4)}
                textAnchor={label === "right" ? "start" : label === "left" ? "end" : "middle"}
                className={cn("text-[10px]", end ? "fill-foreground font-bold" : "fill-muted-foreground font-medium")}
              >
                {s.replace(/ C$/, "")}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
