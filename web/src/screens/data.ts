import { useMemo } from "react"
import { useClaims, useDelays, useMovingoCards, useRoutes } from "@/lib/queries"
import { daysUntil, hasDeparturePassed } from "@/lib/date-utils"
import type { Claim, Delay, MovingoCard } from "@/types"

const deadlineTime = (d: Delay) => (d.claimDeadline ? new Date(d.claimDeadline).getTime() : Number.POSITIVE_INFINITY)

/** Everything the user can claim right now, the closest deadline first. */
export function toClaimOf(delays: Delay[]) {
  return delays
    .filter((d) => !d.dismissed && d.claimable && !d.claimed && hasDeparturePassed(d.date, d.scheduledDeparture))
    .sort(
      (a, b) =>
        deadlineTime(a) - deadlineTime(b) ||
        b.date.localeCompare(a.date) ||
        (b.scheduledDeparture ?? "").localeCompare(a.scheduledDeparture ?? "")
    )
}

export const sumKr = (items: { estimatedCompensation: number }[]) => items.reduce((s, d) => s + d.estimatedCompensation, 0)

/** What has come back, in kr. */
export const receivedKr = (claims: Claim[]) =>
  claims.filter((c) => c.status === "approved").reduce((s, c) => s + (c.actualCompensation ?? c.estimatedCompensation), 0)

/** The Movingo card the user travels on today, if any. */
export function activeCardOf(cards: MovingoCard[], now = Date.now()) {
  return cards.filter((c) => new Date(c.expiryDate).getTime() >= now).sort((a, b) => b.expiryDate.localeCompare(a.expiryDate))[0] ?? null
}

/**
 * A card whose price we guessed and that still decides an amount on screen: it covers a trip to
 * claim or a claim waiting for an answer, or it is in use today.
 */
export function cardToCheck(cards: MovingoCard[], dates: string[], today = new Date().toISOString().slice(0, 10)) {
  const covers = (c: MovingoCard, date: string) => c.purchaseDate <= date && date <= c.expiryDate
  return cards.find((c) => c.priceConfirmed === false && [...dates, today].some((d) => covers(c, d))) ?? null
}

/** Days left to claim, or null when there's no deadline. */
export function daysLeft(delay: Delay) {
  return delay.claimDeadline ? Math.max(0, daysUntil(delay.claimDeadline)) : null
}

/** From this many days left, the deadline shows in red. */
export const URGENT_DAYS = 7

const NUMBER_WORDS = ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio"]

/** "tre" for 3, digits from 11 and up. */
export const countWord = (n: number) => NUMBER_WORDS[n] ?? String(n)

/** Everything Hem shows, from the four lists the server has. */
export function useHomeData() {
  const delays = useDelays()
  const claims = useClaims()
  const routes = useRoutes()
  const { data: cards = [] } = useMovingoCards()
  const toClaim = useMemo(() => toClaimOf(delays.data ?? []), [delays.data])
  return {
    loading: delays.isLoading || claims.isLoading || routes.isLoading,
    refreshing: delays.isFetching || claims.isFetching,
    refresh: () => (delays.refetch(), claims.refetch()),
    routes: routes.data ?? [],
    claims: claims.data ?? [],
    toClaim,
    totalToClaim: sumKr(toClaim),
    totalReceived: receivedKr(claims.data ?? []),
    activeCard: activeCardOf(cards),
    cardToCheck: cardToCheck(cards, [...toClaim, ...(claims.data ?? []).filter((c) => c.status === "submitted")].map((x) => x.date)),
  }
}
