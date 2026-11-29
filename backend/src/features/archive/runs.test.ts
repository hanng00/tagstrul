import { describe, expect, test } from 'bun:test';
import { buildRuns, summarize } from './runs.ts';
import type { RawAnnouncement } from './trafikverket-client.ts';

let id = 0;
function ann(over: Partial<RawAnnouncement>): RawAnnouncement {
  return {
    ActivityId: `a${id++}`,
    ActivityType: 'Avgang',
    AdvertisedTrainIdent: '857',
    AdvertisedTimeAtLocation: '2026-11-27T07:12:00.000+01:00',
    LocationSignature: 'U',
    InformationOwner: 'Mälardalstrafik AB',
    OperationalTransportIdentifiers: [{ Company: '1', Core: '857', Variant: '0', StartDate: '2026-11-27' }],
    ProductInformation: [{ Description: 'Mälartåg' }],
    ...over,
  };
}

describe('buildRuns', () => {
  test('joins departure and arrival and measures delay at arrival', () => {
    const runs = buildRuns(
      [
        ann({ TimeAtLocation: '2026-11-27T07:15:00.000+01:00' }),
        ann({ ActivityType: 'Ankomst', LocationSignature: 'Cst', AdvertisedTimeAtLocation: '2026-11-27T07:50:00.000+01:00', TimeAtLocation: '2026-11-27T08:32:00.000+01:00', Deviation: [{ Description: 'Signalfel' }] }),
      ],
      'U',
      'Cst',
    );
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ train: '857', product: 'Mälartåg', delayMinutes: 42, final: true, cancelled: false, deviations: ['Signalfel'] });
  });

  test('tells apart two trains with the same number', () => {
    const sj = { AdvertisedTrainIdent: '20', OperationalTransportIdentifiers: [{ Company: '1', Core: '----------20', StartDate: '2026-11-27' }] };
    const night = { AdvertisedTrainIdent: '20', OperationalTransportIdentifiers: [{ Company: '9', Core: '-----SNALL21', StartDate: '2026-11-27' }] };
    const runs = buildRuns(
      [
        ann({ ...sj, LocationSignature: 'Cst', AdvertisedTimeAtLocation: '2026-11-27T13:44:00.000+01:00' }),
        ann({ ...sj, ActivityType: 'Ankomst', AdvertisedTimeAtLocation: '2026-11-27T14:23:00.000+01:00', TimeAtLocation: '2026-11-27T14:25:00.000+01:00' }),
        ann({ ...night, ActivityType: 'Ankomst', AdvertisedTimeAtLocation: '2026-11-28T08:00:00.000+01:00', TimeAtLocation: '2026-11-28T08:40:00.000+01:00' }),
      ],
      'Cst',
      'U',
    );
    expect(runs).toHaveLength(1);
    expect(runs[0]!.delayMinutes).toBe(2);
  });

  test('marks estimates as not final and cancellations as final', () => {
    const runs = buildRuns(
      [
        ann({}),
        ann({ ActivityType: 'Ankomst', LocationSignature: 'Cst', AdvertisedTimeAtLocation: '2026-11-27T07:50:00.000+01:00', EstimatedTimeAtLocation: '2026-11-27T08:00:00.000+01:00' }),
        ann({ AdvertisedTrainIdent: '859', OperationalTransportIdentifiers: undefined, AdvertisedTimeAtLocation: '2026-11-27T07:42:00.000+01:00' }),
        ann({ AdvertisedTrainIdent: '859', OperationalTransportIdentifiers: undefined, ActivityType: 'Ankomst', LocationSignature: 'Cst', AdvertisedTimeAtLocation: '2026-11-27T08:20:00.000+01:00', Canceled: true }),
      ],
      'U',
      'Cst',
    );
    expect(runs.map((r) => [r.train, r.delayMinutes, r.final, r.cancelled])).toEqual([
      ['857', 10, false, false],
      ['859', null, true, true],
    ]);
  });
});

describe('summarize', () => {
  test('counts the bands and the median of late trains', () => {
    const base = { train: '1', departurePlanned: '', arrivalPlanned: '', final: true, deviations: [] };
    const s = summarize([
      { ...base, delayMinutes: 2, cancelled: false },
      { ...base, delayMinutes: 12, cancelled: false },
      { ...base, delayMinutes: 25, cancelled: false },
      { ...base, delayMinutes: 41, cancelled: false },
      { ...base, delayMinutes: null, cancelled: true },
      { ...base, delayMinutes: null, cancelled: false },
    ]);
    expect(s).toEqual({ runs: 6, onTime: 1, minor: 1, late: 2, cancelled: 1, unknown: 1, medianLateMinutes: 33 });
  });
});
