import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { getRoutes, updateRouteTimes, userId } from '../../repository.ts';
import { success, badRequest, notFound, internalServerError } from '../../utils/response.ts';
import { hoursSchema, timeWithin } from '../../domain/hours.ts';

const schema = z.object({ hours: hoursSchema });

/** PUT /routes/{routeId}: change the rough hours they travel. */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const uid = userId(event as any);
    const routeId = event.pathParameters?.routeId;
    if (!routeId) return badRequest('routeId is required');
    const body = schema.safeParse(JSON.parse(event.body ?? '{}'));
    if (!body.success) return badRequest(body.error.message);
    const { hours } = body.data;

    const route = (await getRoutes(uid)).find((r) => r.routeId === routeId);
    if (!route) return notFound('Route not found');
    const departureTime = timeWithin(route.departureTime, hours);
    if (!(await updateRouteTimes(uid, routeId, { hours, departureTime }))) return notFound('Route not found');
    return success({ ...route, hours, departureTime });
  } catch (error) {
    return internalServerError(error);
  }
};
