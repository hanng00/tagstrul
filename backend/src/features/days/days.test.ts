import { describe, expect, test } from 'bun:test';
import type { TrainRun } from '../archive/runs.ts';
import type { MovingoCard, Route } from '../../types.ts';
import { buildTripLog, type TripDay } from '../trips/trip-log.ts';
import { buildDelayUpsert, delayIdFor } from '../inbox/DelayRecord.ts';
import { delayMatchForTrip, isInboxTrip } from '../inbox/delay-from-trip.ts';
import { estimateForTrip, payingDelay } from '../../domain/movingo.ts';
import { timeWithin } from '../../domain/hours.ts';
import { buildDayTrains, cardTrains } from './day-trains.ts';
import { rideMatch } from './ride.ts';

const DATE = '2026-12-29';
const NOW = new Date('2026-12-30T12:00:00Z');
const at = (t: string) => `${DATE}T${t}:00.000+01:00`;
const plus = (t: string, m: number) => {
  const n = Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) + m;
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
};

/** A 38 minute trip, `late` minutes late. "cancelled" and "moving" for the other cases. */
function run(train: string, dep: string, late: number | 'cancelled' | 'moving', over: Partial<TrainRun> = {}): TrainRun {
  const arr = plus(dep, 38);
  const n = typeof late === 'number' ? late : 0;
  const cancelled = late === 'cancelled';
  return {
    train,
    product: 'Mälartåg',
    owner: 'Mälardalstrafik AB',
    departurePlanned: at(dep),
    arrivalPlanned: at(arr),
    arrivalActual: typeof late === 'number' ? at(plus(arr, n)) : undefined,
    arrivalEstimated: late === 'moving' ? at(plus(arr, 45)) : undefined,
    delayMinutes: cancelled ? null : late === 'moving' ? 45 : n,
    cancelled,
    final: late !== 'moving',
    deviations: [],
    ...over,
  };
}
const day = (out: TrainRun[], back: TrainRun[] = []): TripDay => ({ date: DATE, out, back, fetchedAt: DATE });
const trains = (out: TrainRun[], back?: TrainRun[], now = NOW) => buildDayTrains(day(out, back), now).trains;

describe('buildDayTrains', () => {
  test('a late train with its times and reason', () => {
    expect(trains([run('817', '07:40', 26, { deviations: ['Signalfel'] })])).toEqual([
      { train: '817', dir: 'out', dep: '07:40', arr: '08:18', arrived: '08:44', late: 26, cancelled: false, final: true, pays: true, operator: 'malartag', product: 'Mälartåg', reason: 'Signalfel' },
    ]);
  });

  test('19 minutes does not pay, 20 does', () => {
    expect(trains([run('1', '07:40', 19), run('2', '08:10', 20)]).map((t) => t.pays)).toEqual([false, true]);
  });

  test('a cancelled train counts by the next one that ran', () => {
    const [t] = trains([run('1', '07:40', 'cancelled'), run('2', '07:50', 'cancelled'), run('3', '08:10', 12)]);
    expect(t).toMatchObject({ cancelled: true, late: 42, pays: true, next: { dep: '08:10', arrived: '09:00' } });
    expect(t!.arrived).toBeUndefined();
  });

  test('a cancelled train with a quick replacement pays nothing', () => {
    expect(trains([run('1', '07:40', 'cancelled'), run('2', '07:50', 0)])[0]).toMatchObject({ late: 10, pays: false });
  });

  test('a replacement on another ticket does not count', () => {
    const other = run('2', '07:50', 0, { owner: 'Snälltåget', product: 'Snälltåget' });
    expect(trains([run('1', '07:40', 'cancelled'), other, run('3', '08:40', 0)])[0]).toMatchObject({ late: 60, next: { dep: '08:40' } });
    expect(trains([other])[0]).toMatchObject({ operator: 'unknown', pays: false });
  });

  test('the last train of the day, cancelled, counts in full', () => {
    expect(trains([run('1', '22:40', 'cancelled')])[0]).toMatchObject({ late: 60, pays: true });
  });

  test('nothing pays before it has arrived', () => {
    expect(trains([run('1', '07:40', 'moving')])[0]).toMatchObject({ late: 45, final: false, pays: false });
    expect(trains([run('1', '07:40', 'cancelled'), run('2', '08:10', 'moving')])[0]).toMatchObject({ final: false, pays: false });
  });

  test('a cancelled train is settled at once when the next one can only get there over an hour later', () => {
    const next = (dep: string) => trains([run('1', '13:15', 'cancelled'), run('2', dep, 'moving', { arrivalEstimated: undefined, delayMinutes: null })])[0]!;
    expect(next('17:15')).toMatchObject({ late: 240, final: true, pays: true, next: { dep: '17:15', final: false } });
    expect(next('14:20')).toMatchObject({ late: 65, pays: true });
    // It could still arrive a few minutes early, and pay less.
    expect(next('14:15')).toMatchObject({ late: 60, final: false, pays: false });
  });

  test('trains that have not left are not listed, and both ways are in time order', () => {
    const now = new Date(at('08:00'));
    expect(trains([run('1', '07:40', 0), run('3', '08:10', 0)], [run('2', '07:20', 0)], now).map((t) => t.train)).toEqual(['2', '1']);
  });

  test("SL's trains count only where UL's fares apply", () => {
    const sl = day([run('1', '07:40', 30, { owner: 'SL', product: 'Pendeltåg' })]);
    const s = (signature: string) => ({ signature, name: signature });
    expect(cardTrains(sl, s('U'), s('Arnc')).out).toHaveLength(1);
    expect(cardTrains(sl, s('Arnc'), s('Flb')).out).toHaveLength(0);
  });
});

const U = { name: 'Uppsala C', uic: '740000005' };
const S = { name: 'Stockholm Central', uic: '740000001' };
const card: MovingoCard = { cardId: 'c', movingoId: 'BWTF8E962', cardType: 'movingo-30', price: 2550, purchaseDate: '2026-12-01', expiryDate: '2026-12-30' };

describe('rideMatch', () => {
  const ride = (runs: TrainRun[], over = {}) => rideMatch({ uid: 'u', from: U, to: S, date: DATE, train: '1', departure: '07:40', runs, routes: [], ...over });

  test('any late train becomes a claimable delay, with the deadline counted from the trip', () => {
    const m = ride([run('1', '07:40', 45)]);
    if (typeof m === 'string') throw new Error(m);
    expect(m).toMatchObject({ claimable: true, routeId: '', claimDeadline: '2027-01-28', delay: { delayMinutes: 45, cancelled: false, operator: 'malartag' } });
    expect(delayIdFor(m)).toBe('2026-12-29_1_740000005_740000001');
    const upsert = buildDelayUpsert('T', m, NOW);
    expect(upsert.ExpressionAttributeValues).toMatchObject({ ':ridden': true, ':dismissed': false, ':claimDeadline': '2027-01-28' });
    expect(upsert.UpdateExpression).not.toContain('arrivalDelayMinutes');
  });

  test("a cancelled train goes by the next one, or by the user's own word", () => {
    const runs = [run('1', '07:40', 'cancelled'), run('2', '08:10', 0)];
    const late = (m: ReturnType<typeof ride>) => (typeof m === 'string' ? m : m.delay.arrivalDelayMinutes);
    expect(late(ride(runs))).toBe(30);
    expect(late(ride(runs, { lateMinutes: 60 }))).toBe(60);
  });

  test('a cancelled train can be claimed before the next one has arrived, when the payout is certain', () => {
    const before = (dep: string) => ride([run('1', '07:40', 'cancelled'), run('2', dep, 'moving', { arrivalEstimated: undefined, delayMinutes: null })]);
    expect(before('11:40')).toMatchObject({ claimable: true, delay: { cancelled: true, delayMinutes: 0, arrivalDelayMinutes: 240 } });
    expect(before('08:10')).toBe('not-late');
  });

  test('refuses trains that were not late, or that do not exist', () => {
    expect(ride([run('1', '07:40', 5)])).toBe('not-late');
    expect(ride([run('1', '07:40', 'moving')])).toBe('not-late');
    expect(ride([run('2', '07:40', 45)])).toBe('missing');
  });
});

describe('estimates for cancelled trains', () => {
  test('in full as before, unless we know when they got there', () => {
    const kr = (arrivalDelayMinutes?: number) => estimateForTrip([card], DATE, ...payingDelay({ delayMinutes: 0, cancelled: true, arrivalDelayMinutes }));
    expect([kr(), kr(60), kr(45), kr(20)]).toEqual([85, 85, 64, 43]);
  });
});

describe('rough hours', () => {
  const route: Route = { routeId: 'r', fromStation: U.name, fromStationUic: U.uic, toStation: S.name, toStationUic: S.uic, departureTime: '07:40', hours: [7, 9] };
  const mine = (out: TrainRun[], r = route) =>
    buildTripLog({ route: r, days: [day(out)], cards: [card], delays: [], picks: new Map(), now: NOW }).trips.filter((t) => t.mine);

  test('any late train in the hours is theirs, not only the closest', () => {
    const out = [run('1', '07:40', 0), run('2', '08:40', 30), run('3', '09:10', 90)];
    expect(mine(out).map((t) => t.train)).toEqual(['2']);
    expect(mine(out, { ...route, hours: undefined }).map((t) => t.train)).toEqual(['1']);
  });

  test('without a late one it is still the closest', () => {
    expect(mine([run('1', '07:10', 0), run('2', '07:45', 3)]).map((t) => t.train)).toEqual(['2']);
  });

  test('a cancelled train with a quick replacement stays out of the inbox', () => {
    const quick = mine([run('1', '07:40', 'cancelled'), run('2', '07:50', 0)])[0]!;
    expect(isInboxTrip(quick)).toBe(false);
    const slow = mine([run('1', '07:40', 'cancelled'), run('2', '08:20', 0)])[0]!;
    expect(isInboxTrip(slow)).toBe(true);
    expect(delayMatchForTrip('u', route, slow, card)).toMatchObject({ claimable: true, estimatedCompensation: 64, delay: { arrivalDelayMinutes: 40 } });
  });

  test('the exact time they had stays when it fits', () => {
    expect(timeWithin('07:40', [7, 9])).toBe('07:40');
    expect(timeWithin('07:40', [16, 19])).toBe('17:30');
    expect(timeWithin(undefined, [7, 9])).toBe('08:00');
    expect(timeWithin('07:40', undefined)).toBe('07:40');
  });
});
