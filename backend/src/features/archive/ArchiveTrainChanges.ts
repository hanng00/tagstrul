import { getTrafikverketApiKey } from '../../config/secrets.ts';
import { ArchiveStore } from './archive-store.ts';
import { pollChanges } from './archive.ts';
import { TrafikverketClient } from './trafikverket-client.ts';

/**
 * Every few minutes: archive every train announcement in Sweden that changed since the
 * last poll. Throws on failure so the Lambda error alarm fires; Trafikverket only keeps
 * about three days, so a poller that stays down loses data for good.
 */
export const handler = async (): Promise<void> => {
  const apiKey = await getTrafikverketApiKey();
  if (!apiKey) throw new Error('No Trafikverket API key; the train archive is not recording');

  const state = await pollChanges(new TrafikverketClient(apiKey), new ArchiveStore());
  console.log(`[ArchiveTrainChanges] Stored ${state.lastCount} changes, change id ${state.lastChangeId}`);
};
