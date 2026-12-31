import type { Claim, MovingoCard } from '../types.ts';
import { estimateCompensation } from './compensation.ts';
import { covers } from './lines.ts';

/**
 * Picks the Movingo card that was valid on the trip date (YYYY-MM-DD).
 *
 * SJ checks the card against the journey, not against today, so a trip made on a
 * card that has since expired is still claimable, and a card bought after the trip
 * is not. Neither is a card for another stretch, when the trip is given. A card saved without
 * stations counts for every trip, since we can't tell. When several cards cover the trip, one
 * bought for its own two stations comes first, and then the one valid the longest.
 */
export function findCardForDate(cards: MovingoCard[], date: string, trip?: { fromStation: string; toStation: string }): MovingoCard | undefined {
  const forTrip = (c: MovingoCard) =>
    Number(!!trip && [c.fromStation, c.toStation].includes(trip.fromStation) && [c.fromStation, c.toStation].includes(trip.toStation));
  const short = (station: string) => station.replace(/ C$/, '');
  const onTrip = (c: MovingoCard) =>
    !trip || !c.fromStation || !c.toStation || covers({ a: short(c.fromStation), b: short(c.toStation) }, { a: short(trip.fromStation), b: short(trip.toStation) });
  return cards
    .filter(onTrip)
    .filter((c) => (!c.purchaseDate || c.purchaseDate.slice(0, 10) <= date) && c.expiryDate.slice(0, 10) >= date)
    .sort((a, b) => forTrip(b) - forTrip(a) || b.expiryDate.localeCompare(a.expiryDate))[0];
}

/**
 * The delay a trip is paid for. A cancelled train counts for how late the user got there on
 * another one, when we know it, and otherwise in full.
 */
export function payingDelay(d: { delayMinutes: number; cancelled: boolean; arrivalDelayMinutes?: number }): [number, boolean] {
  return d.cancelled && d.arrivalDelayMinutes !== undefined ? [d.arrivalDelayMinutes, false] : [d.delayMinutes, d.cancelled];
}

/**
 * What a trip should pay, from the current price of the card that covered it. Worked out when
 * read, never stored, so changing a card's price corrects every estimate. With no card for that
 * day, a rough figure from the newest one.
 */
export function estimateForTrip(cards: MovingoCard[], date: string, delayMinutes: number, cancelled: boolean): number {
  const card = findCardForDate(cards, date) ?? [...cards].sort((a, b) => b.expiryDate.localeCompare(a.expiryDate))[0];
  return card ? estimateCompensation(delayMinutes, cancelled, card) : 0;
}

/**
 * A claim's estimate: from the card's current price while we wait for an answer. An answered
 * claim keeps the amount it had, and so does one whose card has been removed.
 */
export function claimEstimate(
  claim: Pick<Claim, 'fromStation' | 'toStation' | 'date' | 'delayMinutes' | 'estimatedCompensation' | 'status'>,
  cancelled: boolean,
  cards: MovingoCard[],
  arrivalDelayMinutes?: number,
): number {
  if (claim.status !== 'submitted') return claim.estimatedCompensation;
  const card = findCardForDate(cards, claim.date, claim);
  return (card && estimateCompensation(...payingDelay({ delayMinutes: claim.delayMinutes, cancelled, arrivalDelayMinutes }), card)) || claim.estimatedCompensation;
}

/** Prices the web app filled in without asking, until 30 Dec 2026. */
const FILLED_IN_PRICES = [3600, 9900, 36000, 1800];

export function isPriceConfirmed(card: { price: number; priceConfirmed?: boolean }): boolean {
  return card.priceConfirmed ?? !FILLED_IN_PRICES.includes(card.price);
}
