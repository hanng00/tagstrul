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

/** "2 560 kr" → 2560. NaN when it can't be the price of a whole card. */
export function parseCardPrice(s: string): number {
  const n = Number(s.replace(/\s|kr|:-/gi, "").replace(",", "."))
  return n >= 100 && n <= 100_000 ? Math.round(n) : NaN
}

export const checkCardPrice = (s: string) => (parseCardPrice(s) ? null : "Hela kortets pris i kronor, t.ex. 2560")

/**
 * A number and a price typed on their own become a 30-day card from `start`. That is
 * what most commuters have.
 */
export function cardFromNumber(movingoId: string, price: string, start: string): Omit<MovingoCard, "cardId"> {
  return {
    movingoId: movingoId.trim().toUpperCase(),
    cardType: "movingo-30",
    price: parseCardPrice(price),
    priceConfirmed: true,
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
