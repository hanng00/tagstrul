import { describe, expect, test } from 'bun:test';
import type { RawAnnouncement } from '../archive/trafikverket-client.ts';
import { createRanking, type Pair } from './route-ranking.ts';

const DATE = '2026-12-01';
const NOW = new Date('2026-12-02T12:00:00Z');
const at = (t: string) => `${DATE}T${t}:00.000+01:00`;

/** One train from A to B: when it should leave and arrive, and when it arrived. No arrival is a cancelled one. */
function train(id: string, a: string, b: string, dep: string, arr: string, arrived?: string, company = 'Mälardalstrafik AB'): RawAnnouncement[] {
  const base = { AdvertisedTrainIdent: id, Advertised: true, Canceled: !arrived, InformationOwner: company, ScheduledDepartureDateTime: `${DATE}T00:00:00.000+01:00` };
  return [
    { ...base, ActivityId: `${id}a`, ActivityType: 'Avgang', LocationSignature: a, AdvertisedTimeAtLocation: at(dep), TimeAtLocation: arrived && at(dep) },
    { ...base, ActivityId: `${id}b`, ActivityType: 'Ankomst', LocationSignature: b, AdvertisedTimeAtLocation: at(arr), TimeAtLocation: arrived && at(arrived) },
  ];
}
const pair = (from: string, a: string, to: string, b: string): Pair => ({ from, to, a: { signature: a, name: from }, b: { signature: b, name: to } });
const UPPSALA = pair('Stockholm C', 'Cst', 'Uppsala C', 'U');
const SALA = pair('Stockholm C', 'Cst', 'Sala', 'Sl');

describe('createRanking', () => {
  test('counts late trains, and a cancelled one by when the next arrived', () => {
    const ranking = createRanking([UPPSALA]);
    ranking.add(
      DATE,
      [
        ...train('1', 'Cst', 'U', '07:00', '07:40'), // cancelled, the next one arrives 25 min later: half
        ...train('2', 'Cst', 'U', '07:20', '08:00', '08:05'),
        ...train('3', 'U', 'Cst', '16:00', '16:40', '17:25'), // 45 min: three quarters
        ...train('4', 'U', 'Cst', '17:00', '17:40', '17:59'), // 19 min: nothing
      ],
      NOW,
    );
    expect(ranking.routes()).toEqual([{ from: 'Stockholm C', to: 'Uppsala C', runs: 4, paying: 2, perTrip: 0.3125 }]);
  });

  test('the route that is late most often is first, one without trains is left out', () => {
    const ranking = createRanking([UPPSALA, SALA, pair('Uppsala C', 'U', 'Tierp', 'Tip')]);
    ranking.add(DATE, [...train('1', 'Cst', 'U', '07:00', '07:40', '07:40'), ...train('2', 'Cst', 'Sl', '08:00', '09:00', '09:30')], NOW);
    expect(ranking.routes().map((r) => r.to)).toEqual(['Sala', 'Uppsala C']);
  });

  test("leaves out SL's trains, which a Movingo card is not valid on", () => {
    const ranking = createRanking([UPPSALA]);
    ranking.add(DATE, train('1', 'Cst', 'U', '07:00', '07:40', '08:40', 'SL'), NOW);
    expect(ranking.routes()).toEqual([]);
  });
});
