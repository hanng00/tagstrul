/**
 * How often each of the common commutes has been late enough for money back, counted the way
 * the day picker counts: only trains a Movingo card is valid on, and a cancelled train by when
 * the next one arrived.
 */
import { buildDayTrains, cardTrains, type DayTrain } from '../days/day-trains.ts';
import type { RawAnnouncement } from '../archive/trafikverket-client.ts';
import { runsForDay, type Station } from '../trips/trip-source.ts';

/** The same routes as web/src/data/popular-routes.ts, which has a page for each. */
export const RANKED_ROUTES: [string, string][] = [
  ['Stockholm C', 'Uppsala C'],
  ['Stockholm C', 'Västerås C'],
  ['Stockholm C', 'Eskilstuna C'],
  ['Stockholm C', 'Örebro C'],
  ['Stockholm C', 'Sala'],
  ['Uppsala C', 'Arlanda C'],
  ['Uppsala C', 'Knivsta'],
  ['Uppsala C', 'Märsta'],
  ['Västerås C', 'Eskilstuna C'],
  ['Västerås C', 'Köping'],
  ['Örebro C', 'Hallsberg'],
  ['Eskilstuna C', 'Strängnäs'],
  ['Stockholm C', 'Bålsta'],
  ['Stockholm C', 'Enköping'],
  ['Uppsala C', 'Storvreta'],
  ['Uppsala C', 'Tierp'],
];

export interface RankedRoute {
  from: string;
  to: string;
  /** Trains both ways. */
  runs: number;
  /** Of them, 20+ min late or cancelled without a quick replacement. */
  paying: number;
  /** What an average trip gives, as a share of the card's price per day. */
  perTrip: number;
}

export interface Pair {
  from: string;
  to: string;
  a: Station;
  b: Station;
}

/** Half, three quarters or all of the day's price. */
const share = (t: DayTrain) => (!t.pays ? 0 : t.late >= 60 ? 1 : t.late >= 40 ? 0.75 : 0.5);

/** Adds a day at a time, so a month of announcements never has to be in memory at once. */
export function createRanking(pairs: Pair[]) {
  const sums = pairs.map(() => ({ runs: 0, paying: 0, shares: 0 }));
  return {
    add(date: string, announcements: RawAnnouncement[], now: Date) {
      pairs.forEach(({ a, b }, i) => {
        const own = announcements.filter((x) => x.LocationSignature === a.signature || x.LocationSignature === b.signature);
        const day = cardTrains({ date, ...runsForDay(own, date, a.signature, b.signature), fetchedAt: date }, a, b);
        const sum = sums[i]!;
        for (const t of buildDayTrains(day, now).trains) {
          sum.runs++;
          if (t.pays) sum.paying++;
          sum.shares += share(t);
        }
      });
    },
    /** The one that is late most often first. A route without trains is left out. */
    routes(): RankedRoute[] {
      return pairs
        .map(({ from, to }, i) => {
          const { runs, paying, shares } = sums[i]!;
          return { from, to, runs, paying, perTrip: runs ? Math.round((shares / runs) * 10_000) / 10_000 : 0 };
        })
        .filter((r) => r.runs > 0)
        .sort((x, y) => y.paying / y.runs - x.paying / x.runs);
    },
  };
}
