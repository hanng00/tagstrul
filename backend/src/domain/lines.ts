interface Stations {
  a: string;
  b: string;
}

/** The lines Movingo runs on, station by station. The web app has the same list in features/days/lines.ts. */
const LINES = [
  ['Stockholm', 'Sundbyberg', 'Barkarby', 'Bålsta', 'Enköping', 'Västerås', 'Kolbäck', 'Köping', 'Arboga', 'Örebro', 'Örebro S', 'Kumla', 'Hallsberg', 'Laxå'],
  ['Stockholm', 'Märsta', 'Arlanda', 'Knivsta', 'Uppsala', 'Storvreta', 'Vattholma', 'Skyttorp', 'Örbyhus', 'Tobo', 'Tierp', 'Mehedeby', 'Marma', 'Älvkarleby', 'Skutskär', 'Furuvik', 'Gävle'],
  ['Stockholm', 'Flemingsberg', 'Södertälje Syd', 'Nykvarn', 'Läggesta', 'Strängnäs', 'Eskilstuna', 'Kungsör', 'Arboga', 'Örebro'],
  ['Stockholm', 'Flemingsberg', 'Södertälje Syd', 'Gnesta', 'Flen', 'Katrineholm', 'Vingåker', 'Hallsberg'],
  ['Stockholm', 'Flemingsberg', 'Södertälje Syd', 'Vagnhärad', 'Nyköping', 'Kolmården', 'Norrköping', 'Linköping'],
  ['Uppsala', 'Morgongåva', 'Heby', 'Sala', 'Ransta', 'Västerås', 'Kvicksund', 'Eskilstuna', 'Hälleforsnäs', 'Flen', 'Katrineholm', 'Norrköping', 'Linköping'],
];

/** Both ends of the trip are on the card's stretch of one line. */
const within = (card: Stations, trip: Stations) =>
  LINES.some((line) => {
    const [a, b, p, q] = [line.indexOf(card.a), line.indexOf(card.b), line.indexOf(trip.a), line.indexOf(trip.b)] as const;
    if (a < 0 || b < 0 || p < 0 || q < 0) return false;
    return Math.min(p, q) >= Math.min(a, b) && Math.max(p, q) <= Math.max(a, b);
  });

/** Whether a card between two stations is valid on a trip: the same two, or a part of the way. */
export function covers(card: Stations, trip: Stations): boolean {
  if ((card.a === trip.a && card.b === trip.b) || (card.a === trip.b && card.b === trip.a) || within(card, trip)) return true;
  if (LINES.some((l) => l.includes(card.a) && l.includes(card.b))) return false;
  // Two lines: the card goes by way of Stockholm.
  return within({ a: card.a, b: 'Stockholm' }, trip) || within({ a: 'Stockholm', b: card.b }, trip);
}
