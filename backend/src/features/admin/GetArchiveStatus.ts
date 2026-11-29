import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { ArchiveStore, keys, type ChangesState, type DayManifest } from '../archive/archive-store.ts';
import { addDays, isFetchable, oldestFetchableDate, stockholmDate } from '../archive/dates.ts';
import { isAdmin } from '../../utils/auth.ts';
import { forbidden, internalServerError, success } from '../../utils/response.ts';

const DAYS_SHOWN = 21;

export interface ArchiveDayStatus {
  date: string;
  manifest: DayManifest | null;
  changeFiles: number;
  fetchable: boolean;
  downloadUrl?: string;
}

/** GET /admin/archive: is the poller alive, and which days are settled, missing or lost. */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!isAdmin(event as any)) return forbidden('Admin access required');

    const store = new ArchiveStore();
    const now = new Date();
    const today = stockholmDate(now);
    const dates = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, -i));

    const [changes, stations, days] = await Promise.all([
      store.getJson<ChangesState>(keys.changesState),
      store.getJson<{ signature: string; name: string }[]>(keys.stations),
      Promise.all(
        dates.map(async (date): Promise<ArchiveDayStatus> => {
          const [manifest, changeFiles] = await Promise.all([
            store.getJson<DayManifest>(keys.manifest(date)),
            store.countObjects(keys.changesPrefix(date)),
          ]);
          return {
            date,
            manifest,
            changeFiles,
            fetchable: isFetchable(date, now),
            downloadUrl: manifest ? await store.downloadUrl(keys.day(date)) : undefined,
          };
        }),
      ),
    ]);

    return success({
      today,
      oldestFetchable: oldestFetchableDate(now),
      changes: changes ?? {},
      days,
      stations: stations ?? [],
      generatedAt: now.toISOString(),
    });
  } catch (error) {
    return internalServerError(error);
  }
};
