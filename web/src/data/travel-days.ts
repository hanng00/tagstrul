import type { MovingoCardType } from "@/types"

/**
 * What a card's price is divided by. Mirrors backend/src/domain/compensation.ts:
 * cards bought from 8 January 2026 count every day they are valid.
 */
const TRAVEL_DAYS: Record<MovingoCardType, [before: number, after: number]> = {
  "movingo-year": [264, 365],
  "movingo-90": [66, 90],
  "movingo-30": [22, 30],
  "movingo-5-30": [10, 10],
}

export const getTravelDays = (type: MovingoCardType, purchaseDate: string) => TRAVEL_DAYS[type][purchaseDate >= "2026-01-08" ? 1 : 0]
