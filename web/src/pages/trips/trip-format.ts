import type { Trip } from "@/types"

export function dayHeading(date: string) {
  const s = new Date(`${date}T12:00:00`).toLocaleDateString("sv-SE", {
    weekday: "long",
    day: "numeric",
    month: "short",
  })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function signed(minutes: number) {
  return minutes > 0 ? `+${minutes}` : String(minutes)
}

/** The short chip at the end of a row: what happened, and the money when there is some. */
export function tripChip(trip: Trip): { text: string; tone: "red" | "amber" | "grey" | "muted" } {
  const money = trip.compensation ? ` · ${trip.compensation.amount} kr` : ""
  if (trip.cancelled) return { text: trip.verdict === "unpaid" ? "Inställt · ingen ers." : `Inställt${money}`, tone: trip.mine ? "red" : "grey" }
  if (trip.delayMinutes === null) return { text: trip.final ? "?" : "ej framme", tone: "muted" }
  const d = signed(trip.delayMinutes)
  if (trip.verdict === "pending") return { text: `${d} prognos`, tone: "muted" }
  if (trip.verdict === "paid") return { text: `${d}${money}`, tone: "red" }
  if (trip.verdict === "unpaid") return { text: `${d} · ingen ers.`, tone: "red" }
  if (trip.verdict === "near") return { text: `${d} · nära`, tone: "amber" }
  if (trip.verdict === "other" && trip.delayMinutes >= 20) return { text: d, tone: "red" }
  if (trip.verdict === "other" && trip.delayMinutes >= 15) return { text: d, tone: "amber" }
  return { text: d, tone: "grey" }
}

export const toneClass = {
  red: "bg-destructive/10 text-destructive",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  grey: "bg-muted text-muted-foreground",
  muted: "border border-dashed border-border text-muted-foreground",
} as const

/** One line under the row's main line. */
export function tripNote(trip: Trip) {
  const parts = [`mot ${trip.toStation.replace(/ C$/, "")}`, `planerat ${trip.arrivalPlanned}`]
  if (trip.claimed) parts.push("krävd")
  else if (trip.verdict === "near" && trip.delayMinutes !== null) parts.push(`${20 - trip.delayMinutes} min från gränsen`)
  else if (trip.reason) parts.push(trip.reason)
  if (!trip.mine && trip.product) parts.push(trip.product)
  return parts.join(" · ")
}
