/**
 * Every train between two stations on one day, in the shape the day picker shows: when it
 * should have left and arrived, how late you got there, and who ran it.
 */
import { normalizeOperator, type Operator } from '../../domain/operator.ts';
import { isUlAreaPendeltagStation } from '../../data/malartag-stations.ts';
import type { TrainRun } from '../archive/runs.ts';
import type { Direction, TripDay } from '../trips/trip-log.ts';
import type { Station } from '../trips/trip-source.ts';

/** A claim has to be made within this many days of the trip. */
export const CLAIM_DAYS = 30;
/** Our archive began on 29 November, when Trafikverket still had the days from the 26th. There are no trains from before that. */
export const ARCHIVE_START = '2026-11-26';
/** How late you count as when no later train ran that day. */
const NO_TRAIN_MINUTES = 60;
/**
 * From here a cancelled train is settled before the next one has arrived: an hour pays in full, and
 * the next train won't make up the five minutes on top. The claim forms never ask when it arrived.
 */
const SURE_MINUTES = 65;

export interface DayTrain {
  train: string;
  dir: Direction;
  /** HH:MM, local time. */
  dep: string;
  arr: string;
  arrived?: string;
  /** Minutes late at arrival. For a cancelled train, how much later the next one that ran got there. */
  late: number;
  cancelled: boolean;
  /** False until Trafikverket has seen it arrive, so the delay may still change. */
  final: boolean;
  /** Late enough for money back, on a train a Movingo card is valid on. */
  pays: boolean;
  operator: Operator;
  /** What the train is called, e.g. "Mälartåg" or "SJ InterCity". */
  product?: string;
  reason?: string;
  /** The next train that ran, for a cancelled one. */
  next?: { dep: string; arrived: string; /** False while `arrived` is only the plan or an estimate. */ final: boolean };
}

export interface DayTrains {
  date: string;
  trains: DayTrain[];
}

export const operatorOf = (r: TrainRun): Operator => {
  const owner = normalizeOperator(r.owner);
  return owner === 'unknown' ? normalizeOperator(r.product) : owner;
};

/**
 * SL's commuter trains only take a Movingo card between Uppsala, Knivsta and Arlanda, where UL's
 * fares apply. Anywhere else they are left out.
 */
export function cardTrains(day: TripDay, a: Station, b: Station): TripDay {
  if (isUlAreaPendeltagStation(a.signature) && isUlAreaPendeltagStation(b.signature)) return day;
  const ok = (r: TrainRun) => operatorOf(r) !== 'sl';
  return { ...day, out: day.out.filter(ok), back: day.back.filter(ok) };
}

const hhmm = (iso: string) => iso.slice(11, 16);
const minutes = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
const arrival = (r: TrainRun) => r.arrivalActual ?? r.arrivalEstimated ?? r.arrivalPlanned;

/** The next train the same card is valid on that wasn't cancelled. `runs` are one direction, in time order. */
export function nextThatRan(runs: TrainRun[], cancelled: TrainRun): TrainRun | undefined {
  return runs.find(
    (r) => !r.cancelled && Date.parse(r.departurePlanned) > Date.parse(cancelled.departurePlanned) && operatorOf(r) !== 'unknown',
  );
}

/** How late you got there with this train, and whether that is settled. */
export function lateness(runs: TrainRun[], run: TrainRun): { late: number; final: boolean; next?: TrainRun } {
  if (!run.cancelled) return { late: Math.max(0, run.delayMinutes ?? 0), final: run.final };
  const next = nextThatRan(runs, run);
  if (!next) return { late: NO_TRAIN_MINUTES, final: true };
  const late = Math.max(0, minutes(run.arrivalPlanned, arrival(next)));
  // By the timetable, since a train can make up what it is expected to be late.
  const sure = Math.min(late, minutes(run.arrivalPlanned, next.arrivalPlanned)) >= SURE_MINUTES;
  return { late, final: next.final || sure, next };
}

export function buildDayTrains(day: TripDay, now: Date): DayTrains {
  const trains = (['out', 'back'] as const).flatMap((dir) => {
    const runs = day[dir];
    return runs
      .filter((r) => Date.parse(r.departurePlanned) <= now.getTime())
      .map((r): DayTrain => {
        const { late, final, next } = lateness(runs, r);
        const operator = operatorOf(r);
        return {
          train: r.train,
          dir,
          dep: hhmm(r.departurePlanned),
          arr: hhmm(r.arrivalPlanned),
          arrived: r.cancelled ? undefined : hhmm(arrival(r)),
          late,
          cancelled: r.cancelled,
          final,
          pays: final && late >= 20 && operator !== 'unknown',
          operator,
          product: r.product,
          reason: r.deviations.find((d) => !/^inställt\.?$/i.test(d)),
          ...(next ? { next: { dep: hhmm(next.departurePlanned), arrived: hhmm(arrival(next)), final: next.final } } : {}),
        };
      });
  });
  return { date: day.date, trains: trains.sort((a, b) => a.dep.localeCompare(b.dep)) };
}
