/**
 * Route stats: how a commute has been running, in the terms that matter to a Movingo user.
 * Every number is a count of trains in the trip log, so a user can check it train by train.
 *
 * On purpose there is no average delay. Most trains are a minute or two late and a few are
 * ninety, so a mean says "3 min" to someone who sat on a stuck train. We show bands, and the
 * median of the late trains.
 */
import { summarize, type RunSummary, type TrainRun } from '../archive/runs.ts';
import { normalizeOperator, type Operator } from '../../domain/operator.ts';
import type { Direction, TripDay, TripLog } from '../trips/trip-log.ts';

/** Below this many trains we say "too little data" instead of showing a share. */
export const MIN_RUNS = 100;

export interface HourStat {
  /** Departure hour, local time, 0–23. */
  hour: number;
  runs: number;
  /** Trains 20+ min late or cancelled. */
  paying: number;
}

export interface WatchedStat {
  direction: Direction;
  /** The watched time, or "Valda tåg" days when the user picked trains instead. */
  time?: string;
  runs: number;
  paying: number;
  medianLateMinutes: number | null;
  /** What the user's own trains paid, in kr. */
  earned: number;
}

export interface MonthStat {
  /** "2026-11". */
  month: string;
  out: RunSummary;
  back: RunSummary;
}

export interface RouteStats {
  routeId: string;
  stations: [string, string];
  /** The first and last day we have trains for. */
  since: string | null;
  until: string | null;
  days: number;
  /** All trains both ways over the period. */
  total: RunSummary;
  enoughData: boolean;
  months: MonthStat[];
  byHour: { out: HourStat[]; back: HourStat[] };
  watched: WatchedStat[];
  source: 'trafikverket';
}

const hourOf = (iso: string) => Number(iso.slice(11, 13));

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
}

const isPaying = (r: { cancelled: boolean; delayMinutes: number | null }) => r.cancelled || (r.delayMinutes ?? 0) >= 20;

function byHour(runs: TrainRun[]): HourStat[] {
  const hours = new Map<number, HourStat>();
  for (const r of runs) {
    if (!r.final) continue;
    const h = hourOf(r.departurePlanned);
    const stat = hours.get(h) ?? { hour: h, runs: 0, paying: 0 };
    stat.runs++;
    if (isPaying(r)) stat.paying++;
    hours.set(h, stat);
  }
  return [...hours.values()].sort((a, b) => a.hour - b.hour);
}

/** `days` are the trains on the route, `log` the trip log built from the same days. */
export function buildRouteStats(days: TripDay[], log: TripLog): RouteStats {
  const final = (runs: TrainRun[]) => runs.filter((r) => r.final);
  const out = days.flatMap((d) => final(d.out));
  const back = days.flatMap((d) => final(d.back));
  const total = summarize([...out, ...back]);
  const dates = days.map((d) => d.date).sort();

  const months = new Map<string, { out: TrainRun[]; back: TrainRun[] }>();
  for (const d of days) {
    const m = months.get(d.date.slice(0, 7)) ?? { out: [], back: [] };
    m.out.push(...final(d.out));
    m.back.push(...final(d.back));
    months.set(d.date.slice(0, 7), m);
  }

  const watched: WatchedStat[] = (['out', 'back'] as const).flatMap((direction) => {
    const mine = log.trips.filter((t) => t.mine && t.final && t.direction === direction);
    if (mine.length === 0) return [];
    return [
      {
        direction,
        time: log.watched[direction],
        runs: mine.length,
        paying: mine.filter(isPaying).length,
        medianLateMinutes: median(mine.filter((t) => !t.cancelled && (t.delayMinutes ?? 0) >= 20).map((t) => t.delayMinutes!)),
        earned: mine.reduce((sum, t) => sum + (t.compensation?.amount ?? 0), 0),
      },
    ];
  });

  return {
    routeId: log.routeId,
    stations: log.stations,
    since: dates[0] ?? null,
    until: dates.at(-1) ?? null,
    days: days.length,
    total,
    enoughData: total.runs >= MIN_RUNS,
    months: [...months]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, m]) => ({ month, out: summarize(m.out), back: summarize(m.back) })),
    byHour: { out: byHour(out), back: byHour(back) },
    watched,
    source: 'trafikverket',
  };
}

/**
 * Stats for a station pair before anyone tracks it: shown while a user adds a route, so they
 * see what the route is worth before they hand over card and bank details.
 */
export interface DepartureStat {
  /** "07:40", planned departure. */
  time: string;
  runs: number;
  paying: number;
  /** Who runs it, "unknown" for trains Movingo isn't valid on. */
  operator: Operator;
}

export interface PairStats {
  stations: [string, string];
  since: string | null;
  until: string | null;
  days: number;
  total: RunSummary;
  enoughData: boolean;
  /** Per train in the timetable, both ways. Only trains that ran on at least 3 days. */
  departures: { out: DepartureStat[]; back: DepartureStat[] };
  /** What a daily commuter would have got per month, on the reference card. Null without enough data. */
  monthlyKr: number | null;
  reference: { cardLabel: string; cardPrice: number; tripsPerMonth: number };
  source: 'trafikverket';
}

/**
 * A typical card: Movingo 30 dagar, adult, on Uppsala–Stockholm. Other routes cost more.
 * 2 560 kr from 8 Jan 2026, 2 610 kr from 12 Jan 2027:
 * https://www.malardalstrafik.se/en/news/new-prices-from-8-january-2026/
 * https://www.malardalstrafik.se/en/news/new-fares-from-12-january-2027/
 * The web app's example amounts (web/src/data/compensation.ts) use the same price.
 */
export const REFERENCE = { cardLabel: 'Movingo 30 dagar', cardPrice: 2560, travelDays: 30, tripsPerMonth: 42 };

function tier(r: TrainRun): number {
  if (r.cancelled || (r.delayMinutes ?? 0) >= 60) return 1;
  if ((r.delayMinutes ?? 0) >= 40) return 0.75;
  if ((r.delayMinutes ?? 0) >= 20) return 0.5;
  return 0;
}

const operatorOf = (r: TrainRun): Operator => {
  if (r.product?.toLowerCase().includes('snabbtåg')) return 'unknown';
  const owner = normalizeOperator(r.owner);
  return owner === 'unknown' ? normalizeOperator(r.product) : owner;
};

/**
 * Groups by train number, which stays the same in a timetable while the minute can move
 * (817 leaves 07:39 one day and 07:40 the next). The time shown is the most common one.
 */
function departures(runs: TrainRun[]): DepartureStat[] {
  const byTrain = new Map<string, { times: Map<string, number>; runs: number; paying: number; operator: Operator }>();
  for (const r of runs) {
    const s = byTrain.get(r.train) ?? { times: new Map(), runs: 0, paying: 0, operator: operatorOf(r) };
    const time = r.departurePlanned.slice(11, 16);
    s.times.set(time, (s.times.get(time) ?? 0) + 1);
    s.runs++;
    if (isPaying(r)) s.paying++;
    byTrain.set(r.train, s);
  }
  return [...byTrain.values()]
    .filter((s) => s.runs >= 3)
    .map((s) => ({ time: [...s.times].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0], runs: s.runs, paying: s.paying, operator: s.operator }))
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function buildPairStats(days: TripDay[], stations: [string, string]): PairStats {
  const final = (runs: TrainRun[]) => runs.filter((r) => r.final);
  const out = days.flatMap((d) => final(d.out));
  const back = days.flatMap((d) => final(d.back));
  const all = [...out, ...back];
  const total = summarize(all);
  const dates = days.map((d) => d.date).sort();
  const tripPrice = REFERENCE.cardPrice / REFERENCE.travelDays;
  const perTrip = all.length > 0 ? all.reduce((sum, r) => sum + tier(r), 0) / all.length : 0;
  const enoughData = total.runs >= MIN_RUNS;
  return {
    stations,
    since: dates[0] ?? null,
    until: dates.at(-1) ?? null,
    days: days.length,
    total,
    enoughData,
    departures: { out: departures(out), back: departures(back) },
    monthlyKr: enoughData ? Math.round((perTrip * tripPrice * REFERENCE.tripsPerMonth) / 10) * 10 : null,
    reference: { cardLabel: REFERENCE.cardLabel, cardPrice: REFERENCE.cardPrice, tripsPerMonth: REFERENCE.tripsPerMonth },
    source: 'trafikverket',
  };
}
