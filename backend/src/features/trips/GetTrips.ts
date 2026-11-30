import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { userId } from '../../repository.ts';
import { badRequest, internalServerError, notFound, success } from '../../utils/response.ts';
import { loadRoute, loadTripLog, RouteNotFoundError, StationNotFoundError } from './trip-service.ts';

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
    return success(await loadTripLog(uid, route));
  } catch (error) {
    if (error instanceof RouteNotFoundError) return notFound(error.message);
    if (error instanceof StationNotFoundError) return badRequest(error.message);
    return internalServerError(error);
  }
};
