import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { z } from 'zod';
import { isFetchable } from '../archive/dates.ts';
import { isAdmin } from '../../utils/auth.ts';
import { badRequest, forbidden, internalServerError, success } from '../../utils/response.ts';

const lambda = new LambdaClient({});

const schema = z.object({
  dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1).max(7),
});

/**
 * POST /admin/archive/backfill { dates }: fetches whole days from Trafikverket into the archive.
 * Runs the settle Lambda asynchronously; the admin page polls GET /admin/archive for the result.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!isAdmin(event as any)) return forbidden('Admin access required');

    const body = schema.safeParse(JSON.parse(event.body ?? '{}'));
    if (!body.success) return badRequest(body.error.message);

    const queued = body.data.dates.filter((d) => isFetchable(d));
    const skipped = body.data.dates.filter((d) => !isFetchable(d));

    await Promise.all(
      queued.map((date) =>
        lambda.send(
          new InvokeCommand({
            FunctionName: process.env.SETTLE_FUNCTION_NAME!,
            InvocationType: 'Event',
            Payload: Buffer.from(JSON.stringify({ date, trigger: 'backfill' })),
          }),
        ),
      ),
    );

    return success({ queued, skipped });
  } catch (error) {
    return internalServerError(error);
  }
};
