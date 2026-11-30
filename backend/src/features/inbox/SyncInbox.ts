import type { ScheduledEvent } from 'aws-lambda';
import { getAllUserRoutes } from '../../ingestion-repository.ts';
import { notifyClaimable, syncInbox } from './sync-inbox.ts';

/** Every 15 minutes: refreshes every user's inbox from the trip engine, and pushes new claims. */
export const handler = async (_event: ScheduledEvent): Promise<void> => {
  const routes = await getAllUserRoutes();
  if (routes.length === 0) return;
  const result = await syncInbox(routes);
  const sent = await notifyClaimable(result.notify);
  console.log(
    `[SyncInbox] ${result.routes} routes over ${result.pairs} station pairs: wrote ${result.written} delays, ` +
      `${result.newlyClaimable.length} newly claimable, ${sent} pushes`,
  );
};
