/**
 * Builds the trip log for one commute: every train on the route, day by day, with the
 * verdict we reached and each rule we judged it by. The app renders this as is and never
 * re-implements a rule, so what the user sees is exactly what we decided.
 */
import type { TrainRun } from '../archive/runs.ts';
import type { Delay, MovingoCard, MovingoCardType, Route } from '../../types.ts';
import { averageTripPrice, compensationTier, estimateCompensation, getTravelDays } from '../../domain/compensation.ts';
import { findCardForDate, payingDelay } from '../../domain/movingo.ts';
import { normalizeOperator } from '../../domain/operator.ts';
import { closestDeparture } from '../../domain/watched.ts';
import { inHours } from '../../domain/hours.ts';
import { lateness, operatorOf } from '../days/day-trains.ts';
import { CLAIM_WINDOW_DAYS } from '../inbox/DelayRecord.ts';
import { addDays, stockholmDate } from '../archive/dates.ts';

export type Direction = 'out' | 'back';
export type TripVerdict = 'paid' | 'unpaid' | 'near' | 'onTime' | 'pending' | 'other';
export type TripRuleId = 'watched' | 'late' | 'operator' | 'notScheduledChange' | 'card' | 'deadline';

export interface TripRule {
  id: TripRuleId;
  passed: boolean | null;
  label: string;
  detail?: string;
  value?: string;
}

export interface TripCompensation {
  amount: number;
  percent: number;
  tripPrice: number;
  cardLabel: string;
  cardPrice: number;
  travelDays: number;
}

export interface Trip {
  tripId: string;
  routeId: string;
  date: string;
  direction: Direction;
  fromStation: string;
  toStation: string;
  train: string;
  product?: string;
  departurePlanned: string;
  departureActual?: string;
  arrivalPlanned: string;
  arrivalActual?: string;
  delayMinutes: number | null;
  cancelled: boolean;
  final: boolean;
  reason?: string;
  /** For a cancelled train on a route with rough hours, how much later the next train got there. */
  arrivalDelayMinutes?: number;
  mine: boolean;
  /** True when the user said they rode this train, instead of the closest one. */
  picked?: boolean;
  verdict: TripVerdict;
  rules: TripRule[];
  compensation?: TripCompensation;
  delayId?: string;
  claimed?: boolean;
  source: 'trafikverket';
  fetchedAt: string;
}

export interface TripLog {
  routeId: string;
  stations: [string, string];
  watched: { out?: string; back?: string };
  trips: Trip[];
}

export interface TripDay {
  date: string;
  out: TrainRun[];
  back: TrainRun[];
  fetchedAt: string;
}

export interface TripLogInput {
  route: Route;
  days: TripDay[];
  cards: MovingoCard[];
  delays: Delay[];
  /** The user's own choice per day and direction, keyed by `pickKey`. Values are trip ids. */
  picks: Map<string, string>;
  now: Date;
}

const CARD_LABELS: Record<MovingoCardType, string> = {
  'movingo-30': 'Movingo 30 dagar',
  'movingo-90': 'Movingo 90 dagar',
  'movingo-year': 'Movingo år',
  'movingo-5-30': 'Movingo 5/30',
};

const hhmm = (iso: string | undefined) => iso?.slice(11, 16);

/**
 * Commuters add the trip home as its own route (Stockholm C → Uppsala C at 17:40). Its time
 * and rough hours are this route's for the way home, so the closest train home counts as theirs too.
 */
export function withReturnTime<R extends Route>(route: R, all: Route[]): R {
  const reverse = all.find(
    (r) => r.routeId !== route.routeId && r.fromStation === route.toStation && r.toStation === route.fromStation && r.departureTime,
  );
  return reverse ? { ...route, returnTime: reverse.departureTime, returnHours: reverse.hours } : route;
}

/** Late enough to pay, on a train the card is valid on, and settled. */
function isLate(runs: TrainRun[], run: TrainRun): boolean {
  const { late, final } = lateness(runs, run);
  return final && late >= 20 && operatorOf(run) !== 'unknown';
}

export const pickKey = (date: string, direction: Direction) => `${date}|${direction}`;

export function tripIdFor(date: string, direction: Direction, run: Pick<TrainRun, 'train' | 'departurePlanned'>): string {
  return `${date}_${direction}_${run.train}_${hhmm(run.departurePlanned)!.replace(':', '')}`;
}

export function parseTripId(tripId: string): { date: string; direction: Direction } | null {
  const m = /^(\d{4}-\d{2}-\d{2})_(out|back)_[^_]+_\d{4}$/.exec(tripId);
  return m ? { date: m[1]!, direction: m[2] as Direction } : null;
}

/** The same id the hourly poller gives a delay record, so a trip can link to its claim. */
export function delayIdFor(date: string, train: string, fromUic: string, toUic: string): string {
  return `${date}_${train}_${fromUic}_${toUic}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function operatorRule(run: TrainRun): TripRule {
  const op = normalizeOperator(run.owner) !== 'unknown' ? normalizeOperator(run.owner) : normalizeOperator(run.product);
  const who = run.product ?? run.owner ?? 'okänd operatör';
  return op === 'unknown'
    ? { id: 'operator', passed: false, label: 'Ditt kort gäller inte på tåget', detail: who }
    : { id: 'operator', passed: true, label: 'Ditt kort gäller på tåget', detail: who };
}

export function buildTripLog({ route, days, cards, delays, picks, now }: TripLogInput): TripLog {
  const watched = { out: route.departureTime, back: route.returnTime };
  const delaysById = new Map(delays.map((d) => [d.delayId, d]));
  const today = stockholmDate(now);
  const trips: Trip[] = [];

  for (const day of days) {
    for (const direction of ['out', 'back'] as const) {
      const runs = day[direction].filter((r) => Date.parse(r.departurePlanned) <= now.getTime());
      const watchedTime = watched[direction];
      const picked = picks.get(pickKey(day.date, direction));
      const pickedIndex = picked ? runs.findIndex((r) => tripIdFor(day.date, direction, r) === picked) : -1;
      const hours = direction === 'out' ? route.hours : route.returnHours;
      const lateInHours = hours ? runs.findIndex((r) => inHours(hhmm(r.departurePlanned)!, hours) && isLate(day[direction], r)) : -1;
      const own =
        pickedIndex >= 0 ? pickedIndex : lateInHours >= 0 ? lateInHours : closestDeparture(runs.map((r) => hhmm(r.departurePlanned)!), watchedTime);
      const [from, to] = direction === 'out' ? [route.fromStation, route.toStation] : [route.toStation, route.fromStation];
      const [fromUic, toUic] =
        direction === 'out' ? [route.fromStationUic, route.toStationUic] : [route.toStationUic, route.fromStationUic];

      runs.forEach((run, i) => {
        const mine = i === own;
        const delayId = delayIdFor(day.date, run.train, fromUic, toUic);
        const delay = delaysById.get(delayId);
        trips.push(
          judge({
            run,
            date: day.date,
            direction,
            from,
            to,
            routeId: route.routeId,
            mine,
            picked: mine && pickedIndex >= 0,
            watchedTime,
            card: findCardForDate(cards, day.date, { fromStation: from, toStation: to }),
            delay,
            today,
            fetchedAt: day.fetchedAt,
            arrivalDelayMinutes: hours && run.cancelled ? lateness(day[direction], run).late : undefined,
          }),
        );
      });
    }
  }

  trips.sort((a, b) => b.date.localeCompare(a.date) || a.departurePlanned.localeCompare(b.departurePlanned));
  return { routeId: route.routeId, stations: [route.fromStation, route.toStation], watched, trips };
}

interface JudgeInput {
  run: TrainRun;
  date: string;
  direction: Direction;
  from: string;
  to: string;
  routeId: string;
  mine: boolean;
  picked: boolean;
  watchedTime?: string;
  card?: MovingoCard;
  delay?: Delay;
  today: string;
  fetchedAt: string;
  arrivalDelayMinutes?: number;
}

function judge(i: JudgeInput): Trip {
  const { run, card, delay } = i;
  const late = run.cancelled ? (i.arrivalDelayMinutes ?? 60) >= 20 : (run.delayMinutes ?? 0) >= 20;

  const watchedRule: TripRule = i.picked
    ? { id: 'watched', passed: true, label: 'Du åkte med detta', detail: 'Du valde tåget själv' }
    : i.mine
      ? { id: 'watched', passed: true, label: 'Din avgång', detail: `Närmast ${i.watchedTime}, som du bevakar` }
      : i.watchedTime
        ? { id: 'watched', passed: false, label: 'Inte din avgång', detail: `Du bevakar ${i.watchedTime}` }
        : { id: 'watched', passed: false, label: 'Ingen bevakad tid', detail: 'Du bevakar ingen tid åt det här hållet' };

  const deadline = delay?.claimDeadline ?? addDays(i.date, CLAIM_WINDOW_DAYS);
  const daysLeft = daysBetween(i.today, deadline);

  const rules: TripRule[] = [
    watchedRule,
    {
      id: 'late',
      passed: !run.final ? null : late,
      label: 'Minst 20 min sent vid ankomst',
      detail: !run.final ? 'Tåget är inte framme än enligt Trafikverket' : undefined,
      value: run.cancelled ? 'Inställt' : run.delayMinutes !== null ? `${run.delayMinutes} min` : undefined,
    },
    operatorRule(run),
    delay?.likelyScheduledChange
      ? { id: 'notScheduledChange', passed: false, label: 'Tidtabellsändring', detail: 'Aviserat mer än 72 h innan avgång' }
      : { id: 'notScheduledChange', passed: true, label: 'Ingen tidtabellsändring', detail: 'Inget aviserat mer än 72 h innan' },
    card
      ? { id: 'card', passed: true, label: 'Giltigt Movingo-kort', detail: CARD_LABELS[card.cardType] }
      : { id: 'card', passed: false, label: 'Inget Movingo-kort den dagen', detail: 'Lägg till kortet under Profil' },
    daysLeft >= 0
      ? { id: 'deadline', passed: true, label: 'Inom kravtiden', value: `${daysLeft} d kvar` }
      : { id: 'deadline', passed: false, label: 'Kravtiden har gått ut', detail: `Sista dag var ${deadline}` },
  ];

  // A failed rule makes the later money rules moot: show them as not checked.
  const firstFail = rules.findIndex((r) => r.passed === false);
  if (firstFail >= 0) rules.forEach((r, n) => n > firstFail && r.id !== 'watched' && (r.passed = null));
  const payable = late && rules.every((r) => r.id === 'late' || r.passed === true);
  const ordered = [...rules].sort((a, b) => Number(a.passed !== false) - Number(b.passed !== false));

  const verdict: TripVerdict = !i.mine
    ? 'other'
    : !run.final
      ? 'pending'
      : late
        ? payable
          ? 'paid'
          : 'unpaid'
        : (run.delayMinutes ?? 0) >= 15
          ? 'near'
          : 'onTime';

  const paying = payingDelay({ delayMinutes: run.delayMinutes ?? 0, cancelled: run.cancelled, arrivalDelayMinutes: i.arrivalDelayMinutes });
  const compensation: TripCompensation | undefined =
    verdict === 'paid' && card
      ? {
          amount: estimateCompensation(...paying, card),
          percent: Math.round(compensationTier(...paying) * 100),
          tripPrice: Math.round(averageTripPrice(card)),
          cardLabel: CARD_LABELS[card.cardType],
          cardPrice: card.price,
          travelDays: getTravelDays(card.cardType, card.purchaseDate),
        }
      : undefined;

  return {
    tripId: tripIdFor(i.date, i.direction, run),
    routeId: i.routeId,
    date: i.date,
    direction: i.direction,
    fromStation: i.from,
    toStation: i.to,
    train: run.train,
    product: run.product,
    departurePlanned: hhmm(run.departurePlanned)!,
    departureActual: hhmm(run.departureActual ?? run.departureEstimated),
    arrivalPlanned: hhmm(run.arrivalPlanned)!,
    arrivalActual: hhmm(run.arrivalActual ?? run.arrivalEstimated),
    delayMinutes: run.cancelled ? null : run.delayMinutes,
    cancelled: run.cancelled,
    final: run.final,
    reason: run.deviations[0],
    ...(i.arrivalDelayMinutes !== undefined ? { arrivalDelayMinutes: i.arrivalDelayMinutes } : {}),
    mine: i.mine,
    ...(i.picked ? { picked: true } : {}),
    verdict,
    rules: ordered,
    compensation,
    ...(delay ? { delayId: delay.delayId, claimed: delay.claimed } : {}),
    source: 'trafikverket',
    fetchedAt: i.fetchedAt,
  };
}
