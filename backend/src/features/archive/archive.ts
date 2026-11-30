import { addDays, isFetchable, stockholmDate } from './dates.ts';
import { keys, type ChangesState, type DayManifest } from './archive-store.ts';
import { ResponseTooLargeError, type RawAnnouncement, type RawStation, type QueryResult } from './trafikverket-client.ts';

/** What the archive jobs need from Trafikverket. */
export interface AnnouncementSource {
  changes(changeId: string | undefined): Promise<QueryResult<RawAnnouncement>>;
  window(from: string, to: string): Promise<QueryResult<RawAnnouncement>>;
  stations(): Promise<QueryResult<RawStation>>;
}

/** What the archive jobs need from storage. */
export interface ArchiveWriter {
  putJsonl(key: string, items: unknown[]): Promise<number>;
  putJson(key: string, value: unknown): Promise<void>;
  getJson<T>(key: string): Promise<T | null>;
}

/**
 * Appends everything that changed since the last poll to `changes/`, and moves the
 * change id forward. Runs every few minutes. A failed poll leaves the change id where
 * it was, so the next poll picks up the missed changes (Trafikverket keeps ~3 days).
 */
export async function pollChanges(source: AnnouncementSource, store: ArchiveWriter, now = new Date()) {
  const state = (await store.getJson<ChangesState>(keys.changesState)) ?? {};
  try {
    const { items, lastChangeId } = await source.changes(state.lastChangeId);
    if (items.length > 0) {
      await store.putJsonl(keys.changes(stockholmDate(now), now, items.length), items);
    }
    const next: ChangesState = {
      lastChangeId: lastChangeId ?? state.lastChangeId,
      lastPollAt: now.toISOString(),
      lastCount: items.length,
    };
    await store.putJson(keys.changesState, next);
    return next;
  } catch (err) {
    if (err instanceof ResponseTooLargeError) {
      // After a long outage the backlog is too big to send in one go. Start the feed over from
      // now; the morning settle job (or a backfill) still captures the missed days in full.
      await store.putJson(keys.changesState, {
        lastPollAt: now.toISOString(),
        lastCount: 0,
        lastError: 'Change backlog too large; restarted the feed. Backfill the missed days.',
        lastErrorAt: now.toISOString(),
      } satisfies ChangesState);
      return { lastCount: 0 } satisfies ChangesState;
    }
    await store.putJson(keys.changesState, {
      ...state,
      lastError: err instanceof Error ? err.message : String(err),
      lastErrorAt: now.toISOString(),
    } satisfies ChangesState);
    throw err;
  }
}

/** Two-hour windows covering one service day, in local Swedish time. */
export function dayWindows(date: string, hours = 2): [string, string][] {
  const windows: [string, string][] = [];
  for (let h = 0; h < 24; h += hours) {
    const from = `${date}T${String(h).padStart(2, '0')}:00:00`;
    const end = h + hours;
    const to = end >= 24 ? `${addDays(date, 1)}T00:00:00` : `${date}T${String(end).padStart(2, '0')}:00:00`;
    windows.push([from, to]);
  }
  return windows;
}

/** Splits a local-time window ("2026-11-27T06:00:00") in two halves. */
export function splitWindow(from: string, to: string): [[string, string], [string, string]] {
  const a = Date.parse(`${from}Z`);
  const b = Date.parse(`${to}Z`);
  const mid = new Date(a + Math.round((b - a) / 2 / 60000) * 60000).toISOString().slice(0, 19);
  return [
    [from, mid],
    [mid, to],
  ];
}

/**
 * Fetches a window, halving it whenever Trafikverket says the answer is too big
 * (a weekday's morning rush across Sweden can be).
 */
export async function fetchWindow(source: AnnouncementSource, from: string, to: string, minMinutes = 15): Promise<RawAnnouncement[]> {
  try {
    return (await source.window(from, to)).items;
  } catch (err) {
    const minutes = (Date.parse(`${to}Z`) - Date.parse(`${from}Z`)) / 60000;
    if (!(err instanceof ResponseTooLargeError) || minutes <= minMinutes) throw err;
    const [first, second] = splitWindow(from, to);
    return [...(await fetchWindow(source, ...first, minMinutes)), ...(await fetchWindow(source, ...second, minMinutes))];
  }
}

/** Keeps the newest version of each announcement, by ActivityId and ModifiedTime. */
export function latestVersions(items: RawAnnouncement[]): RawAnnouncement[] {
  const byId = new Map<string, RawAnnouncement>();
  for (const item of items) {
    const prev = byId.get(item.ActivityId);
    if (!prev || (item.ModifiedTime ?? '') >= (prev.ModifiedTime ?? '')) byId.set(item.ActivityId, item);
  }
  return [...byId.values()].sort(
    (a, b) =>
      a.AdvertisedTimeAtLocation.localeCompare(b.AdvertisedTimeAtLocation) ||
      a.LocationSignature.localeCompare(b.LocationSignature) ||
      a.ActivityType.localeCompare(b.ActivityType),
  );
}

export type SettleOutcome =
  | { status: 'settled'; manifest: DayManifest }
  | { status: 'kept'; manifest: DayManifest; fetched: number; reason: string }
  | { status: 'skipped'; date: string; reason: string };

/**
 * Fetches one whole service day from Trafikverket and writes it as the settled day file.
 *
 * Used by the morning job (yesterday) and by backfills from the admin page. A day that
 * already has a fuller settled file is never replaced by a thinner one, which protects the
 * archive when an old day is half outside Trafikverket's ~3 day window.
 */
export async function settleDay(
  date: string,
  source: AnnouncementSource,
  store: ArchiveWriter,
  options: { now?: Date; trigger?: DayManifest['trigger'] } = {},
): Promise<SettleOutcome> {
  const now = options.now ?? new Date();
  if (!isFetchable(date, now)) {
    return { status: 'skipped', date, reason: 'Trafikverket no longer has this day (about 3 days back)' };
  }

  const fetched: RawAnnouncement[] = [];
  for (const [from, to] of dayWindows(date)) {
    fetched.push(...(await fetchWindow(source, from, to)));
  }
  const announcements = latestVersions(fetched);

  const existing = await store.getJson<DayManifest>(keys.manifest(date));
  if (existing && !existing.partial && existing.announcements > announcements.length * 1.02) {
    return {
      status: 'kept',
      manifest: existing,
      fetched: announcements.length,
      reason: 'The stored day has more announcements than Trafikverket returns now',
    };
  }

  const bytes = await store.putJsonl(keys.day(date), announcements);
  await writeStationSplit(date, announcements, store);
  const manifest: DayManifest = {
    date,
    announcements: announcements.length,
    stations: new Set(announcements.map((a) => a.LocationSignature)).size,
    partial: date >= stockholmDate(now),
    settledAt: now.toISOString(),
    trigger: options.trigger ?? 'schedule',
    bytes,
  };
  await store.putJson(keys.manifest(date), manifest);
  return { status: 'settled', manifest };
}

/** Writes one file per station for a settled day. Runs a few uploads at a time. */
export async function writeStationSplit(date: string, announcements: RawAnnouncement[], store: ArchiveWriter) {
  const byStation = new Map<string, RawAnnouncement[]>();
  for (const a of announcements) {
    const list = byStation.get(a.LocationSignature);
    if (list) list.push(a);
    else byStation.set(a.LocationSignature, [a]);
  }
  const entries = [...byStation];
  for (let i = 0; i < entries.length; i += 25) {
    await Promise.all(entries.slice(i, i + 25).map(([sig, items]) => store.putJsonl(keys.station(date, sig), items)));
  }
  return byStation.size;
}

/** Refreshes Trafikverket's station list, used to turn signatures like "Cst" into names. */
export async function refreshStations(source: AnnouncementSource, store: ArchiveWriter) {
  const { items } = await source.stations();
  const stations = items
    .filter((s) => s.LocationSignature && s.AdvertisedLocationName)
    .map((s) => ({ signature: s.LocationSignature, name: s.AdvertisedLocationName }))
    .sort((a, b) => a.name.localeCompare(b.name, 'sv'));
  if (stations.length > 0) await store.putJson(keys.stations, stations);
  return stations.length;
}
