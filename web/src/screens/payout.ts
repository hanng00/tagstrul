import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { claimProviderFor } from "@/lib/claim-provider"
import { events } from "@/lib/posthog"
import { queryKeys } from "@/lib/queries"
import type { Claim } from "@/types"

/** The train company often pays within a week or two. We ask after one; the user can answer sooner. */
export const PAYOUT_DAYS = 7

const DAY = 86_400_000

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number) {
  return new Date(new Date(iso).getTime() + days * DAY).toISOString().slice(0, 10)
}

/** Who pays a claim. Claims don't carry the operator, and almost every commuter is on Mälartåg. */
export const PROVIDER = claimProviderFor("malartag").name

/** The day the money should have arrived by. */
export function expectedBy(c: Claim) {
  return addDays(c.submittedAt.slice(0, 10), PAYOUT_DAYS)
}

/*
 * "Inte än, fråga igen om en vecka" is kept on this device: the server has no field for it
 * yet, and asking again on another phone does no harm.
 */
const snoozeKey = (claimId: string) => `tagstrul.snooze.${claimId}`

export function snoozedUntil(claimId: string): string | null {
  try {
    return localStorage.getItem(snoozeKey(claimId))
  } catch {
    return null
  }
}

/** "Inte än": ask again in a week. */
export function snoozeClaim(claimId: string) {
  try {
    localStorage.setItem(snoozeKey(claimId), addDays(today(), 7))
  } catch {
    // Private mode: we ask again next time.
  }
}

/** Time to ask "har du fått pengarna?": the money is due and the user hasn't put us off. */
export function needsAnswer(c: Claim) {
  const t = today()
  const snooze = snoozedUntil(c.claimId)
  return c.status === "submitted" && expectedBy(c) <= t && (!snooze || snooze <= t)
}

/** How far through the usual wait a claim is, 0 to 1. */
export function waitProgress(c: Claim) {
  const start = new Date(c.submittedAt).getTime()
  return Math.min(1, Math.max(0.04, (Date.now() - start) / (PAYOUT_DAYS * DAY)))
}

export type PayoutAnswer = { claimId: string; answer: "paid"; kr: number } | { claimId: string; answer: "rejected" | "notYet" }

/** The answer to "har du fått pengarna?". */
export function useAnswerClaim() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (a: PayoutAnswer) => {
      if (a.answer === "paid") return api.updateClaimStatus(a.claimId, "approved", a.kr)
      if (a.answer === "rejected") return api.updateClaimStatus(a.claimId, "rejected")
      snoozeClaim(a.claimId)
    },
    onSuccess: (_result, a) => {
      if (a.answer === "paid") events.payoutConfirmed({ kr: a.kr })
      if (a.answer === "rejected") events.payoutRejected()
      return queryClient.invalidateQueries({ queryKey: queryKeys.claims })
    },
  })
}
