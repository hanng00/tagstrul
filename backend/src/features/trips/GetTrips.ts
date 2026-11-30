import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { userId } from '../../repository.ts';
import { badRequest, internalServerError, notFound, success } from '../../utils/response.ts';
import { loadRoute, loadTripLog, RouteNotFoundError, StationNotFoundError, syncInbox } from './trip-service.ts';

/**
 * GET /routes/{routeId}/trips: every train both ways on the user's commute over the last
 * week, with the verdict and the rules behind it.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const uid = userId(event as any);
    const routeId = event.pathParameters?.routeId;
    if (!routeId) return badRequest('routeId is required');

    const route = await loadRoute(uid, routeId);
    const log = await loadTripLog(uid, route);

    // A train the user picked while it was still running may have turned claimable since.
    const pickedLateWithoutClaim = log.trips.filter(
      (t) => t.picked && t.final && !t.delayId && (t.cancelled || (t.delayMinutes ?? 0) >= 20),
    );
    if (pickedLateWithoutClaim.length > 0) {
      await syncInbox(uid, route, [], pickedLateWithoutClaim);
      return success(await loadTripLog(uid, route));
    }
    return success(log);
  } catch (error) {
    if (error instanceof RouteNotFoundError) return notFound(error.message);
    if (error instanceof StationNotFoundError) return badRequest(error.message);
    return internalServerError(error);
  }
};
