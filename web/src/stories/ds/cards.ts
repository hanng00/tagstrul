import type { MovingoCard, MovingoCardType } from "@/types"

/** True when the card covered the given day (YYYY-MM-DD). */
export function validOn(card: MovingoCard, date: string) {
  return card.purchaseDate <= date && date <= card.expiryDate
}

/** The last day a card of this type is valid, from its first day. */
export function expiryFromType(type: MovingoCardType, start: string): string {
  const d = new Date(start)
  if (type === "movingo-year") d.setFullYear(d.getFullYear() + 1)
  else if (type === "movingo-90") d.setDate(d.getDate() + 89)
  else d.setDate(d.getDate() + 29)
  return d.toISOString().slice(0, 10)
}

/** What a card usually costs, so the user doesn't have to look it up. */
export const CARD_PRICE: Record<MovingoCardType, number> = {
  "movingo-30": 3600,
  "movingo-90": 9900,
  "movingo-year": 36000,
  "movingo-5-30": 1800,
}

/**
 * For the prototype: a number typed on its own becomes a 30-day card from `start`. That is
 * what most commuters have; the card can be changed under Profil.
 */
export function cardFromNumber(movingoId: string, start: string): Omit<MovingoCard, "cardId"> {
  return {
    movingoId: movingoId.trim().toUpperCase(),
    cardType: "movingo-30",
    price: CARD_PRICE["movingo-30"],
    purchaseDate: start,
    expiryDate: expiryFromType("movingo-30", start),
  }
}

/** The format SJ accepts: 9 or 10 letters and digits. */
export const isCardNumber = (s: string) => /^[A-Za-z0-9]{9,10}$/.test(s.trim())

export function cardDates(card: MovingoCard) {
  const f = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }).replace(/\.$/, "")
  return `${f(card.purchaseDate)} till ${f(card.expiryDate)}`
}
