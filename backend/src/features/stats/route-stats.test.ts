import { describe, expect, test } from 'bun:test';
import { buildPairStats, buildRouteStats, MIN_RUNS } from './route-stats.ts';
import { buildTripLog, type TripDay } from '../trips/trip-log.ts';
import type { TrainRun } from '../archive/runs.ts';
import type { MovingoCard, Route } from '../../types.ts';

const route: Route = { routeId: 'r1', fromStation: 'Uppsala C', fromStationUic: 'U', toStation: 'Stockholm C', toStationUic: 'S', departureTime: '07:40' };
const card: MovingoCard = { cardId: 'c', movingoId: 'm', cardType: 'movingo-30', price: 2700, purchaseDate: '2026-10-01', expiryDate: '2026-12-31' };

function run(date: string, dep: string, delay: number | null, cancelled = false): TrainRun {
  return {
    train: dep.replace(':', ''),
    owner: 'Mälartåg',
    product: 'Mälartåg',
    departurePlanned: `${date}T${dep}:00.000+01:00`,
    arrivalPlanned: `${date}T${dep}:00.000+01:00`,
    delayMinutes: cancelled ? null : delay,
    cancelled,
    final: delay !== null || cancelled,
    deviations: [],
  };
}

const days: TripDay[] = [
  { date: '2026-10-31', out: [run('2026-10-31', '07:40', 2)], back: [], fetchedAt: '' },
  { date: '2026-11-02', out: [run('2026-11-02', '07:40', 45), run('2026-11-02', '08:10', 0)], back: [run('2026-11-02', '17:37', 0, true)], fetchedAt: '' },
  { date: '2026-11-03', out: [run('2026-11-03', '07:40', 21), run('2026-11-03', '08:10', null)], back: [run('2026-11-03', '17:37', 8)], fetchedAt: '' },
];

describe('buildRouteStats', () => {
  const log = buildTripLog({ route, days, cards: [card], delays: [], picks: new Map(), now: new Date('2026-11-04T12:00:00Z') });
  const stats = buildRouteStats(days, log);

  test('counts final trains in bands, newest month first', () => {
    expect(stats.total).toMatchObject({ runs: 6, onTime: 2, minor: 1, late: 2, cancelled: 1 });
    expect(stats.months.map((m) => m.month)).toEqual(['2026-11', '2026-10']);
    expect(stats.months[0]!.out).toMatchObject({ runs: 3, late: 2, medianLateMinutes: 33 });
    expect(stats).toMatchObject({ since: '2026-10-31', until: '2026-11-03', days: 3, enoughData: 6 >= MIN_RUNS });
  });

  test('late share by departure hour', () => {
    expect(stats.byHour.out).toEqual([
      { hour: 7, runs: 3, paying: 2 },
      { hour: 8, runs: 1, paying: 0 },
    ]);
    expect(stats.byHour.back).toEqual([{ hour: 17, runs: 2, paying: 1 }]);
  });

  test('your own departures, with what they paid', () => {
    // 2700 / 30 = 90 kr a trip: 45 min pays 75 % (68 kr), 21 min pays 50 % (45 kr).
    expect(stats.watched).toEqual([
      { direction: 'out', time: '07:40', runs: 3, paying: 2, medianLateMinutes: 33, earned: 113 },
    ]);
  });
});

describe('buildPairStats', () => {
  test('per departure, both ways, only times seen on 3+ days', () => {
    const d = (date: string, delay: number): TripDay => ({ date, out: [run(date, '07:40', delay), run(date, '09:10', 0)], back: [], fetchedAt: '' });
    const pair = buildPairStats([d('2026-11-01', 45), d('2026-11-02', 2), d('2026-11-03', 21), { ...d('2026-11-04', 0), out: [run('2026-11-04', '07:40', 0)] }], ['Uppsala C', 'Stockholm C']);
    expect(pair.departures.out).toEqual([
      { time: '07:40', runs: 4, paying: 2, operator: 'malartag' },
      { time: '09:10', runs: 3, paying: 0, operator: 'malartag' },
    ]);
    expect(pair).toMatchObject({ days: 4, enoughData: false, monthlyKr: null });
  });

  test('says who runs each departure, and that Movingo is no use on a high-speed train', () => {
    const as = (time: string, owner: string, product: string) => (date: string) => ({ ...run(date, time, 0), owner, product });
    const trains = [as('16:15', 'SJ', 'SJ Regional'), as('16:21', 'SJ', 'SJ Snabbtåg'), as('17:11', 'Mälardalstrafik AB', 'Mälartåg')];
    const day = (date: string): TripDay => ({ date, out: trains.map((t) => t(date)), back: [], fetchedAt: '' });
    const pair = buildPairStats(['2026-11-01', '2026-11-02', '2026-11-03'].map(day), ['Stockholm C', 'Örebro C']);
    expect(pair.departures.out.map((d) => d.operator)).toEqual(['sj', 'unknown', 'malartag']);
  });

  test('a month is worth 42 trips on the Uppsala–Stockholm card', () => {
    // 100 trains, 20 of them 25 min late: 20 % x 50 % x (2560 / 30) kr x 42 trips = 358 kr.
    const out = Array.from({ length: 100 }, (_, i) => run('2026-11-02', '07:40', i < 20 ? 25 : 0));
    const pair = buildPairStats([{ date: '2026-11-02', out, back: [], fetchedAt: '' }], ['Uppsala C', 'Stockholm C']);
    expect(pair).toMatchObject({ enoughData: true, monthlyKr: 360, reference: { cardPrice: 2560 } });
  });
});
