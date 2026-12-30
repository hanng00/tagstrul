import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { updateMovingoCardPrice, userId } from '../../repository.ts';
import { success, badRequest, notFound, internalServerError } from '../../utils/response.ts';

const schema = z.object({ price: z.number().positive() });

/** PUT /movingo-cards/{cardId}: change what the user paid for the card. */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const uid = userId(event as any);
    const cardId = event.pathParameters?.cardId;
    if (!cardId) return badRequest('Missing cardId');
    const body = schema.safeParse(JSON.parse(event.body ?? '{}'));
    if (!body.success) return badRequest('Invalid request body');
    if (!(await updateMovingoCardPrice(uid, cardId, body.data.price))) return notFound('Card not found');
    return success({ cardId, price: body.data.price, priceConfirmed: true });
  } catch (err) {
    console.error(err);
    return internalServerError(err);
  }
};
