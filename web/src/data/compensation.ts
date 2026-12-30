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

/** The answer to "Hur mycket ersättning får jag?", the same wherever it is asked. */
export const compensationAnswer = `Med Movingo får du 50 % av snittpriset per resa vid 20–39 min försening, 75 % vid 40–59 min och 100 % vid 60+ min eller inställd avgång. Snittpriset är kortets pris delat med antalet dagar. Med ett 30-dagarskort för ${EXAMPLE_CARD.price.toLocaleString("sv-SE")} kr blir det ungefär ${TIERS.map((t) => t.exampleKr).join(", ").replace(/, (\d+)$/, " eller $1")} kr.`
