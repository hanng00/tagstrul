import type { DynamoDBStreamEvent } from 'aws-lambda';
import { getUserRoutes } from '../../ingestion-repository.ts';
import { syncInbox } from './sync-inbox.ts';

/**
 * Runs when a user adds a route, so today's and yesterday's late trains show up right away
 * instead of at the next scheduled sync. No pushes: the user is in the app.
 */
export const handler = async (event: DynamoDBStreamEvent): Promise<void> => {
  const userIds = new Set<string>();
  for (const record of event.Records) {
    const pk = record.dynamodb?.NewImage?.PK?.S;
    const sk = record.dynamodb?.NewImage?.SK?.S;
    if (record.eventName === 'INSERT' && pk?.startsWith('USER#') && sk?.startsWith('ROUTE#')) userIds.add(pk.slice(5));
  }
  for (const userId of userIds) {
    const result = await syncInbox(await getUserRoutes(userId));
    console.log(`[SyncNewRoutes] ${userId}: wrote ${result.written} delays`);
  }
};
