import { describe, expect, test } from 'bun:test';
import { buildTripLog, parseTripId, pickKey, tripIdFor, withReturnTime, type TripDay } from './trip-log.ts';
import type { TrainRun } from '../archive/runs.ts';
import type { Delay, MovingoCard, Route } from '../../types.ts';
import { closestDeparture } from '../../domain/watched.ts';

const DATE = '2026-11-27';
const NOW = new Date('2026-11-28T12:00:00Z');

const route: Route = {
  routeId: 'r1',
  fromStation: 'Uppsala C',
  fromStationUic: '7400003',
  toStation: 'Stockholm C',
  toStationUic: '7400001',
  departureTime: '07:40',
};

const card: MovingoCard = {
  cardId: 'c1',
  movingoId: 'm1',
  cardType: 'movingo-30',
  price: 2700,
  purchaseDate: '2026-11-01',
  expiryDate: '2026-12-01',
};

function run(train: string, dep: string, delay: number | null, extra: Partial<TrainRun> = {}): TrainRun {
  return {
    train,
    product: 'Mälartåg',
    owner: 'Mälartåg',
    departurePlanned: `${DATE}T${dep}:00.000+01:00`,
    arrivalPlanned: `${DATE}T${dep}:00.000+01:00`.replace(/T(\d\d)/, (_, h) => `T${String(Number(h) + 1).padStart(2, '0')}`),
    arrivalActual: delay === null ? undefined : `${DATE}T09:00:00.000+01:00`,
    delayMinutes: delay,
    cancelled: false,
    final: delay !== null,
    deviations: [],
    ...extra,
  };
}

const day = (out: TrainRun[], back: TrainRun[] = []): TripDay => ({ date: DATE, out, back, fetchedAt: DATE });

function log(out: TrainRun[], opts: { picks?: Map<string, string>; cards?: MovingoCard[]; delays?: Delay[]; back?: TrainRun[] } = {}) {
  return buildTripLog({
    route,
    days: [day(out, opts.back)],
    cards: opts.cards ?? [card],
    delays: opts.delays ?? [],
    picks: opts.picks ?? new Map(),
    now: NOW,
  });
}

describe('closestDeparture', () => {
  test('picks the closest within an hour, earlier on a tie', () => {
    expect(closestDeparture(['07:09', '07:44', '07:51'], '07:40')).toBe(1);
    expect(closestDeparture(['07:30', '07:50'], '07:40')).toBe(0);
    expect(closestDeparture(['09:00'], '07:40')).toBe(-1);
    expect(closestDeparture(['07:40'], undefined)).toBe(-1);
  });
});

describe('buildTripLog', () => {
  test('only the train closest to the watched time is yours', () => {
    const trips = log([run('817', '07:44', 42), run('265', '07:51', 30)]).trips;
    expect(trips.map((t) => [t.train, t.mine, t.verdict])).toEqual([
      ['817', true, 'paid'],
      ['265', false, 'other'],
    ]);
    // Mälartåg card price 2700 / 30 days = 90 kr a trip, 75% at 42 minutes.
    expect(trips[0]!.compensation).toMatchObject({ amount: 68, percent: 75, tripPrice: 90, travelDays: 30 });
  });

  test('a pick wins over the closest train', () => {
    const late = run('265', '07:51', 30);
    const picks = new Map([[pickKey(DATE, 'out'), tripIdFor(DATE, 'out', late)]]);
    const trips = log([run('817', '07:44', 2), late], { picks }).trips;
    expect(trips.find((t) => t.train === '817')!.mine).toBe(false);
    const picked = trips.find((t) => t.train === '265')!;
    expect(picked).toMatchObject({ mine: true, picked: true, verdict: 'paid' });
    expect(picked.rules.find((r) => r.id === 'watched')!.label).toBe('Du åkte med detta');
  });

  test('without a watched time home, no train is yours until you pick one', () => {
    const trips = log([], { back: [run('850', '17:37', 25)] }).trips;
    expect(trips[0]).toMatchObject({ direction: 'back', mine: false, verdict: 'other', fromStation: 'Stockholm C' });
  });

  test('the route home sets the watched time home', () => {
    const home: Route = { ...route, routeId: 'r2', fromStation: 'Stockholm C', toStation: 'Uppsala C', departureTime: '17:40' };
    const withHome = withReturnTime(route, [route, home]);
    expect(withHome.returnTime).toBe('17:40');
    const trips = buildTripLog({ route: withHome, days: [day([], [run('850', '17:37', 25), run('48', '17:44', 0)])], cards: [card], delays: [], picks: new Map(), now: NOW }).trips;
    expect(trips.map((t) => [t.train, t.mine, t.verdict])).toEqual([
      ['850', true, 'paid'],
      ['48', false, 'other'],
    ]);
  });

  test('verdicts: near, on time, pending', () => {
    expect(log([run('1', '07:40', 17)]).trips[0]!.verdict).toBe('near');
    expect(log([run('1', '07:40', 3)]).trips[0]!.verdict).toBe('onTime');
    expect(log([run('1', '07:40', null)]).trips[0]!.verdict).toBe('pending');
  });

  test('late without a card is late, not paid, and says why', () => {
    const trip = log([run('1', '07:40', 45)], { cards: [] }).trips[0]!;
    expect(trip.verdict).toBe('unpaid');
    expect(trip.compensation).toBeUndefined();
    expect(trip.rules[0]).toMatchObject({ id: 'card', passed: false });
  });

  test('a train the card does not cover is unpaid', () => {
    const trip = log([run('1', '07:40', 45, { owner: 'Snälltåget', product: 'Snälltåget' })]).trips[0]!;
    expect(trip.verdict).toBe('unpaid');
    expect(trip.rules[0]).toMatchObject({ id: 'operator', passed: false });
  });

  test('cancelled pays in full', () => {
    const trip = log([run('1', '07:40', null, { cancelled: true, final: true })]).trips[0]!;
    expect(trip).toMatchObject({ verdict: 'paid', delayMinutes: null });
    expect(trip.compensation!.percent).toBe(100);
  });

  test('links to the inbox delay with the poller id', () => {
    const delay = { delayId: `${DATE}_817_7400003_7400001`, claimed: true, claimDeadline: '2026-12-20' } as Delay;
    const trip = log([run('817', '07:44', 42)], { delays: [delay] }).trips[0]!;
    expect(trip).toMatchObject({ delayId: delay.delayId, claimed: true });
    expect(trip.rules.find((r) => r.id === 'deadline')!.value).toBe('22 d kvar');
  });

  test('leaves out trains that have not left yet', () => {
    const now = new Date(`${DATE}T07:00:00Z`); // 08:00 in Stockholm
    const trips = buildTripLog({ route, days: [day([run('1', '07:44', 0), run('2', '08:30', null)])], cards: [card], delays: [], picks: new Map(), now }).trips;
    expect(trips.map((t) => t.train)).toEqual(['1']);
  });

  test('trip ids round-trip', () => {
    const id = tripIdFor(DATE, 'back', run('850', '17:37', 0));
    expect(id).toBe('2026-11-27_back_850_1737');
    expect(parseTripId(id)).toEqual({ date: DATE, direction: 'back' });
    expect(parseTripId('nope')).toBeNull();
  });
});
