import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { deleteTripPick, putTripPick, userId } from '../../repository.ts';
import { badRequest, internalServerError, notFound, success } from '../../utils/response.ts';
import { parseTripId } from './trip-log.ts';
import { loadRoute, loadTripLog, RouteNotFoundError, StationNotFoundError, followPick } from './trip-service.ts';

/**
 * POST /routes/{routeId}/trips/{tripId}/pick: "Jag åkte med detta". The train becomes the
 * user's own for that day and direction, instead of the one closest to the watched time.
 * DELETE on the same path undoes it. Either way the inbox follows: a late own train enters
 * it, and a train that is no longer theirs leaves it unless it was already claimed.
 * Answers with the trip log for that day.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const uid = userId(event as any);
    const { routeId, tripId } = event.pathParameters ?? {};
    const parsed = tripId ? parseTripId(decodeURIComponent(tripId)) : null;
    if (!routeId || !tripId || !parsed) return badRequest('routeId and a valid tripId are required');
    const id = decodeURIComponent(tripId);
    const { date, direction } = parsed;

    const route = await loadRoute(uid, routeId);
    const before = await loadTripLog(uid, route, [date]);
    const sameLeg = (t: { direction: string }) => t.direction === direction;
    if (!before.trips.some((t) => t.tripId === id)) return notFound(`No trip ${id}`);

    if (event.httpMethod === 'DELETE') await deleteTripPick(uid, routeId, date, direction);
    else await putTripPick(uid, routeId, date, direction, id);

    const after = await loadTripLog(uid, route, [date]);
    await followPick(uid, route, before.trips.filter(sameLeg), after.trips.filter(sameLeg));
    return success(await loadTripLog(uid, route, [date]));
  } catch (error) {
    if (error instanceof RouteNotFoundError) return notFound(error.message);
    if (error instanceof StationNotFoundError) return badRequest(error.message);
    return internalServerError(error);
  }
};
