/**
 * Where a commute's trains come from, per day:
 * - Days Trafikverket still has (about three back, including today) are asked for live,
 *   filtered to the two stations, so today's trains are minutes old.
 * - Older days come from the settled archive, from the per-station files when the day has
 *   them and from the whole day otherwise.
 */
import { ArchiveStore, keys } from '../archive/archive-store.ts';
import { addDays, isFetchable } from '../archive/dates.ts';
import { buildRuns, type TrainRun } from '../archive/runs.ts';
import { TrafikverketClient, type RawAnnouncement } from '../archive/trafikverket-client.ts';
import { latestVersions } from '../archive/archive.ts';
import type { TripDay } from './trip-log.ts';
import { MALARTAG_STATIONS } from '../../data/malartag-stations.ts';

export type Station = { signature: string; name: string };

export interface AnnouncementLoader {
  live(signatures: string[], date: string): Promise<RawAnnouncement[] | null>;
  archived(signatures: string[], date: string): Promise<RawAnnouncement[] | null>;
}

/**
 * Finds Trafikverket's station by the name the app stores ("Uppsala C"). Names come from SJ's
 * station list and mostly match Trafikverket's; the Mälartåg list maps UIC codes to
 * signatures for the ones that don't.
 */
export function findStation(name: string, stations: Station[], uic?: string): Station | undefined {
  const needle = name.trim().toLowerCase();
  const byName = stations.find((s) => s.name.toLowerCase() === needle) ?? stations.find((s) => s.signature.toLowerCase() === needle);
  if (byName) return byName;
  const malartag = uic ? MALARTAG_STATIONS.find((s) => s.uic === uic) : undefined;
  return malartag ? { signature: malartag.signature, name: malartag.name } : undefined;
}

/** Runs both ways between two stations, for departures planned on `date`. */
export function runsForDay(announcements: RawAnnouncement[], date: string, a: string, b: string): { out: TrainRun[]; back: TrainRun[] } {
  const onDate = (r: TrainRun) => r.departurePlanned.slice(0, 10) === date;
  const latest = latestVersions(announcements);
  return {
    out: buildRuns(latest, a, b).filter(onDate),
    back: buildRuns(latest, b, a).filter(onDate),
  };
}

export async function loadTripDays(
  loader: AnnouncementLoader,
  from: Station,
  to: Station,
  dates: string[],
  now: Date,
): Promise<TripDay[]> {
  const signatures = [from.signature, to.signature];
  const days = await Promise.all(
    dates.map(async (date): Promise<TripDay | null> => {
      const live = isFetchable(date, now) ? await loader.live(signatures, date).catch(() => null) : null;
      const announcements = live ?? (await loader.archived(signatures, date));
      if (!announcements) return null;
      return { date, ...runsForDay(announcements, date, from.signature, to.signature), fetchedAt: live ? now.toISOString() : date };
    }),
  );
  return days.filter((d): d is TripDay => d !== null);
}

/** Settled days never change, so a warm Lambda keeps them. */
const archiveCache = new Map<string, RawAnnouncement[] | null>();

/** `keep: false` is for reading many stations once, which would fill the memory. */
export function createLoader(store: ArchiveStore, client: TrafikverketClient | undefined, { keep = true } = {}): AnnouncementLoader {
  return {
    async live(signatures, date) {
      if (!client) return null;
      // Arrivals of late evening trains land after midnight, so read into the next morning.
      const { items } = await client.atStations(signatures, `${date}T00:00:00`, `${addDays(date, 1)}T04:00:00`);
      return items;
    },
    async archived(signatures, date) {
      const cacheKey = `${date}|${signatures.join(',')}`;
      if (archiveCache.has(cacheKey)) return archiveCache.get(cacheKey)!;
      const split = await Promise.all(signatures.map((s) => store.getJsonl<RawAnnouncement>(keys.station(date, s))));
      let result: RawAnnouncement[] | null;
      if (split.every((s) => s !== null)) {
        result = split.flat() as RawAnnouncement[];
      } else {
        const wanted = new Set(signatures);
        result = (await store.getJsonl<RawAnnouncement>(keys.day(date)))?.filter((a) => wanted.has(a.LocationSignature)) ?? null;
      }
      if (result && keep) archiveCache.set(cacheKey, result);
      return result;
    },
  };
}
