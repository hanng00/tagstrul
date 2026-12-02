/** The choices for how far from the watched time a train still counts as the user's. */
export const WINDOWS = [0, 15, 30, 60] as const

export function windowLabel(w: number) {
  return w === 0 ? "Exakt" : `±${w} min`
}

function hhmm(mins: number) {
  const t = (mins + 1440) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`
}

/** "07:10–08:10" for 07:40 ±30. */
export function windowRange(time: string, w: number) {
  const [h, m] = time.split(":").map(Number)
  const at = h * 60 + m
  return w === 0 ? time : `${hhmm(at - w)}–${hhmm(at + w)}`
}
