import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { request } from "@/lib/api-client"
import { queryKeys } from "@/lib/queries"
import { formatKr } from "@/pages/home/format"
import type { TrainLike } from "../ds"
import type { Tip } from "../mocks/db"
import { addDays, today } from "./payout/payout"

/** Prototype-only data: answers to "har du fått pengarna?" and tips. The fake backend stores them. */

export function useAnswerClaim() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (a: { claimId: string; answer: "paid"; kr: number } | { claimId: string; answer: "rejected" | "notYet" }) => {
      if (a.answer === "paid") return api.updateClaimStatus(a.claimId, "approved", a.kr)
      if (a.answer === "rejected") return api.updateClaimStatus(a.claimId, "rejected")
      return request(`/claims/${a.claimId}/snooze`, { method: "PUT", body: JSON.stringify({ until: addDays(today(), 7) }) })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.claims }),
  })
}

export function useTips() {
  return useQuery({ queryKey: ["tips"], queryFn: () => request<Tip[]>("/tips") })
}

export function useSendTip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => request<Tip>("/tips", { method: "POST", body: JSON.stringify({ name }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tips"] }),
  })
}

export const tipsPaidKr = (tips: Tip[]) => tips.reduce((s, t) => s + (t.paidKr ?? 0), 0)

/** The text a tip sends: the train, how late, and what they can get. */
export const tipMessage = (t: TrainLike) =>
  `Sitter du på ${t.scheduledDeparture}-tåget? Det är ${t.delayMinutes} min sent, så du kan få ~${formatKr(t.estimatedCompensation ?? 0)} tillbaka på ditt Movingo. Tågstrul fyller i kravet åt dig:`
