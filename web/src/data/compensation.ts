/**
 * What Movingo pays when a Mälartåg is late: a share of the average price per trip, which is
 * the card's price divided by its number of days. There is no fixed amount in kronor.
 * https://www.malardalstrafik.se/en/customer-service/compensation-in-case-of-delay/
 */
export const EXAMPLE_CARD = { label: "Movingo 30 dagar, Uppsala–Stockholm", price: 2560, days: 30 }

const tripPrice = EXAMPLE_CARD.price / EXAMPLE_CARD.days

export const TIERS = [
  { minutes: "20–39 min", percent: 50 },
  { minutes: "40–59 min", percent: 75 },
  { minutes: "60+ min", percent: 100 },
].map((t) => ({ ...t, exampleKr: Math.round((tripPrice * t.percent) / 100) }))
