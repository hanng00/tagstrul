import { getTrafikverketApiKey } from '../../config/secrets.ts';
import { ArchiveStore, keys } from './archive-store.ts';
import { refreshStations, settleDay, type SettleOutcome } from './archive.ts';
import { addDays, isIsoDate, stockholmDate } from './dates.ts';
import { TrafikverketClient } from './trafikverket-client.ts';

/** `{ date }` or `{ dates }` from the admin backfill; anything else (the schedule) settles yesterday. */
export interface SettleEvent {
  date?: string;
  dates?: string[];
  trigger?: 'schedule' | 'backfill';
}

/**
 * Writes the settled file for whole service days. Every morning it settles yesterday, when all
 * trains have arrived and Trafikverket still has the day. The admin page invokes it for backfills.
 */
export const handler = async (event: SettleEvent = {}): Promise<SettleOutcome[]> => {
  const apiKey = await getTrafikverketApiKey();
  if (!apiKey) throw new Error('No Trafikverket API key; cannot settle train days');

  const client = new TrafikverketClient(apiKey);
  const store = new ArchiveStore();
  const requested = event.dates ?? (event.date ? [event.date] : [addDays(stockholmDate(), -1)]);
  const dates = requested.filter(isIsoDate);
  const trigger = event.trigger ?? (event.date || event.dates ? 'backfill' : 'schedule');

  const outcomes: SettleOutcome[] = [];
  for (const date of dates) {
    const outcome = await settleDay(date, client, store, { trigger });
    console.log(`[SettleTrainDay] ${date}: ${outcome.status}`, JSON.stringify(outcome));
    outcomes.push(outcome);
  }

  // Keep the station list fresh once a day, and fill it on first use.
  if (trigger === 'schedule' || !(await store.getJson(keys.stations))) {
    const count = await refreshStations(client, store);
    console.log(`[SettleTrainDay] Refreshed ${count} stations`);
  }
  return outcomes;
};
