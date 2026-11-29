import { describe, expect, test } from 'bun:test';
import { dayWindows, fetchWindow, splitWindow, latestVersions, pollChanges, settleDay, type AnnouncementSource, type ArchiveWriter } from './archive.ts';
import { keys, decodeJsonl, encodeJsonl, type DayManifest } from './archive-store.ts';
import { addDays, isFetchable, oldestFetchableDate, stockholmDate } from './dates.ts';
import { ResponseTooLargeError, type RawAnnouncement } from './trafikverket-client.ts';

const NOW = new Date('2026-11-29T15:00:00Z'); // 16:00 in Stockholm

function ann(over: Partial<RawAnnouncement> = {}): RawAnnouncement {
  return {
    ActivityId: 'a1',
    ActivityType: 'Avgang',
    AdvertisedTrainIdent: '857',
    AdvertisedTimeAtLocation: '2026-11-28T07:12:00.000+01:00',
    LocationSignature: 'U',
    ModifiedTime: '2026-11-28T07:00:00.000Z',
    ...over,
  };
}

class MemoryStore implements ArchiveWriter {
  json = new Map<string, unknown>();
  jsonl = new Map<string, unknown[]>();
  async putJsonl(key: string, items: unknown[]) {
    this.jsonl.set(key, items);
    return 100;
  }
  async putJson(key: string, value: unknown) {
    this.json.set(key, value);
  }
  async getJson<T>(key: string) {
    return (this.json.get(key) as T) ?? null;
  }
}

function source(over: Partial<AnnouncementSource> = {}): AnnouncementSource {
  return {
    changes: async () => ({ items: [], lastChangeId: 'c1' }),
    window: async () => ({ items: [] }),
    stations: async () => ({ items: [] }),
    ...over,
  };
}

describe('dates', () => {
  test('uses the Swedish calendar day', () => {
    expect(stockholmDate(new Date('2026-11-29T23:30:00Z'))).toBe('2026-11-30');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  test('only the last three days can be fetched', () => {
    expect(oldestFetchableDate(NOW)).toBe('2026-11-26');
    expect(isFetchable('2026-11-26', NOW)).toBe(true);
    expect(isFetchable('2026-11-25', NOW)).toBe(false);
    expect(isFetchable('2026-11-30', NOW)).toBe(false);
  });
});

describe('pollChanges', () => {
  test('stores the changes and moves the change id forward', async () => {
    const store = new MemoryStore();
    store.json.set(keys.changesState, { lastChangeId: 'c0' });
    let asked: string | undefined;
    const state = await pollChanges(
      source({ changes: async (id) => ((asked = id), { items: [ann(), ann({ ActivityId: 'a2' })], lastChangeId: 'c1' }) }),
      store,
      NOW,
    );
    expect(asked).toBe('c0');
    expect(state).toMatchObject({ lastChangeId: 'c1', lastCount: 2 });
    expect([...store.jsonl.keys()]).toEqual(['changes/date=2026-11-29/150000-2.jsonl.gz']);
  });

  test('writes no file when nothing changed', async () => {
    const store = new MemoryStore();
    await pollChanges(source(), store, NOW);
    expect(store.jsonl.size).toBe(0);
    expect(store.json.get(keys.changesState)).toMatchObject({ lastChangeId: 'c1', lastCount: 0 });
  });

  test('restarts the feed when the backlog is too large to send', async () => {
    const store = new MemoryStore();
    store.json.set(keys.changesState, { lastChangeId: 'old' });
    const tooBig = source({ changes: async () => Promise.reject(new ResponseTooLargeError('too big')) });
    await pollChanges(tooBig, store, NOW);
    const state = store.json.get(keys.changesState) as { lastChangeId?: string; lastError?: string };
    expect(state.lastChangeId).toBeUndefined();
    expect(state.lastError).toContain('Backfill');
  });

  test('keeps the old change id and records the error when Trafikverket fails', async () => {
    const store = new MemoryStore();
    store.json.set(keys.changesState, { lastChangeId: 'c0' });
    const failing = source({ changes: async () => Promise.reject(new Error('502')) });
    await expect(pollChanges(failing, store, NOW)).rejects.toThrow('502');
    expect(store.json.get(keys.changesState)).toMatchObject({ lastChangeId: 'c0', lastError: '502' });
  });
});

describe('settleDay', () => {
  test('covers the whole day in two-hour windows', () => {
    const windows = dayWindows('2026-11-28');
    expect(windows).toHaveLength(12);
    expect(windows[0]).toEqual(['2026-11-28T00:00:00', '2026-11-28T02:00:00']);
    expect(windows[11]).toEqual(['2026-11-28T22:00:00', '2026-11-29T00:00:00']);
  });

  test('halves a window until Trafikverket accepts it', async () => {
    expect(splitWindow('2026-11-27T06:00:00', '2026-11-27T08:00:00')).toEqual([
      ['2026-11-27T06:00:00', '2026-11-27T07:00:00'],
      ['2026-11-27T07:00:00', '2026-11-27T08:00:00'],
    ]);
    const asked: string[] = [];
    const items = await fetchWindow(
      source({
        window: async (from, to) => {
          asked.push(`${from.slice(11, 16)}-${to.slice(11, 16)}`);
          if (to.slice(11) > from.slice(11) && Date.parse(`${to}Z`) - Date.parse(`${from}Z`) > 3600_000) throw new ResponseTooLargeError('too big');
          return { items: [ann({ ActivityId: from })] };
        },
      }),
      '2026-11-27T06:00:00',
      '2026-11-27T08:00:00',
    );
    expect(asked).toEqual(['06:00-08:00', '06:00-07:00', '07:00-08:00']);
    expect(items).toHaveLength(2);
  });

  test('keeps the newest version of each announcement', () => {
    const items = latestVersions([
      ann({ ModifiedTime: '2026-11-28T07:00:00Z' }),
      ann({ ModifiedTime: '2026-11-28T07:30:00Z', TimeAtLocation: 'late' }),
      ann({ ActivityId: 'a2', AdvertisedTimeAtLocation: '2026-11-28T06:00:00.000+01:00' }),
    ]);
    expect(items.map((i) => i.ActivityId)).toEqual(['a2', 'a1']);
    expect(items[1]!.TimeAtLocation).toBe('late');
  });

  test('writes the day file and its manifest', async () => {
    const store = new MemoryStore();
    const outcome = await settleDay('2026-11-28', source({ window: async (from) => ({ items: from.endsWith('06:00:00') ? [ann()] : [] }) }), store, {
      now: NOW,
      trigger: 'backfill',
    });
    expect(outcome.status).toBe('settled');
    expect(store.jsonl.get(keys.day('2026-11-28'))).toHaveLength(1);
    expect(store.json.get(keys.manifest('2026-11-28'))).toMatchObject({ announcements: 1, stations: 1, partial: false, trigger: 'backfill' });
  });

  test('marks today as partial', async () => {
    const store = new MemoryStore();
    await settleDay('2026-11-29', source(), store, { now: NOW });
    expect((store.json.get(keys.manifest('2026-11-29')) as DayManifest).partial).toBe(true);
  });

  test('refuses days Trafikverket no longer has', async () => {
    const outcome = await settleDay('2026-11-20', source(), new MemoryStore(), { now: NOW });
    expect(outcome.status).toBe('skipped');
  });

  test('never replaces a fuller settled day with a thinner fetch', async () => {
    const store = new MemoryStore();
    store.json.set(keys.manifest('2026-11-26'), { date: '2026-11-26', announcements: 70000, partial: false } as DayManifest);
    const outcome = await settleDay('2026-11-26', source({ window: async () => ({ items: [ann()] }) }), store, { now: NOW });
    expect(outcome.status).toBe('kept');
    expect(store.jsonl.size).toBe(0);
  });
});

describe('jsonl encoding', () => {
  test('round-trips through gzip', () => {
    const items = [{ a: 1 }, { b: 'å' }];
    expect(decodeJsonl(encodeJsonl(items))).toEqual(items);
  });
});
