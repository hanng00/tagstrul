import type { ProtoClaim } from "../../mocks/db"

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString()
}

const base = { fromStation: "Uppsala C", toStation: "Stockholm C", scheduledDeparture: "07:40" }

/** One claim that's due an answer, one still within the usual wait, and two that are done. */
export const payoutClaims: ProtoClaim[] = [
  { ...base, claimId: "c-due", delayId: "dd1", date: daysAgo(32).slice(0, 10), delayMinutes: 48, estimatedCompensation: 170, status: "submitted", submittedAt: daysAgo(30) },
  { ...base, claimId: "c-wait", delayId: "dd2", fromStation: "Stockholm C", toStation: "Uppsala C", scheduledDeparture: "17:40", date: daysAgo(7).slice(0, 10), delayMinutes: 25, estimatedCompensation: 85, status: "submitted", submittedAt: daysAgo(6) },
  { ...base, claimId: "c-paid", delayId: "dd3", date: daysAgo(60).slice(0, 10), delayMinutes: 65, estimatedCompensation: 170, actualCompensation: 170, status: "approved", submittedAt: daysAgo(58), resolvedAt: daysAgo(35) },
  { ...base, claimId: "c-no", delayId: "dd4", date: daysAgo(75).slice(0, 10), delayMinutes: 22, estimatedCompensation: 85, status: "rejected", submittedAt: daysAgo(73), resolvedAt: daysAgo(50) },
]
