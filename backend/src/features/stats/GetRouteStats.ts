import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { userId } from '../../repository.ts';
import { badRequest, internalServerError, notFound, success } from '../../utils/response.ts';
import { addDays, stockholmDate } from '../archive/dates.ts';
import { loadRoute, loadTrips, RouteNotFoundError, StationNotFoundError } from '../trips/trip-service.ts';
import { buildRouteStats } from './route-stats.ts';

/** How far back route stats reach. The archive started on 26 Nov 2026, so early on it is less. */
export const STATS_DAYS = 60;

/**
 * GET /routes/{routeId}/stats: how the commute has been running, from every train both ways
 * in the archive: monthly bands, late share by departure hour, and the user's own departures.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const uid = userId(event as any);
    const routeId = event.pathParameters?.routeId;
    if (!routeId) return badRequest('routeId is required');

    const route = await loadRoute(uid, routeId);
    const now = new Date();
    const dates = Array.from({ length: STATS_DAYS }, (_, i) => addDays(stockholmDate(now), -i - 1));
    const { days, log } = await loadTrips(uid, route, dates, now);
    return success(buildRouteStats(days, log));
  } catch (error) {
    if (error instanceof RouteNotFoundError) return notFound(error.message);
    if (error instanceof StationNotFoundError) return badRequest(error.message);
    return internalServerError(error);
  }
};
