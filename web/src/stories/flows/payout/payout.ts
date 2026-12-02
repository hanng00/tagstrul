import type { Claim } from "@/types"
import type { ProtoClaim } from "../../mocks/db"

export const PROVIDER = "Mälardalstrafik"

/** Mälardalstrafik usually pays within two to four weeks. We ask after four. */
export const PAYOUT_DAYS = 28

const DAY = 86_400_000

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number) {
  return new Date(new Date(iso).getTime() + days * DAY).toISOString().slice(0, 10)
}

/** The day the money should have arrived by. */
export function expectedBy(c: Claim) {
  return addDays(c.submittedAt.slice(0, 10), PAYOUT_DAYS)
}

/** Time to ask "har du fått pengarna?": the money is due and the user hasn't put us off. */
export function needsAnswer(c: ProtoClaim) {
  const t = today()
  return c.status === "submitted" && expectedBy(c) <= t && (!c.snoozedUntil || c.snoozedUntil <= t)
}

/** How far through the usual wait a claim is, 0 to 1. */
export function waitProgress(c: Claim) {
  const start = new Date(c.submittedAt).getTime()
  return Math.min(1, Math.max(0.04, (Date.now() - start) / (PAYOUT_DAYS * DAY)))
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }).replace(/\.$/, "")
}
