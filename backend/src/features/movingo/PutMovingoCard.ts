import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { updateMovingoCard, userId } from '../../repository.ts';
import { MOVINGO_ID_REGEX } from './PostMovingoCard.ts';
import { success, badRequest, notFound, internalServerError } from '../../utils/response.ts';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const schema = z
  .object({
    price: z.number().positive(),
    movingoId: z.string().regex(MOVINGO_ID_REGEX),
    purchaseDate: isoDate,
    expiryDate: isoDate,
    fromStation: z.string().min(1),
    toStation: z.string().min(1),
  })
  .partial()
  .refine((b) => Object.keys(b).length > 0, 'Nothing to change');

/** PUT /movingo-cards/{cardId}: change a saved card: its price, number, dates or stations. */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const uid = userId(event as any);
    const cardId = event.pathParameters?.cardId;
    if (!cardId) return badRequest('Missing cardId');
    const body = schema.safeParse(JSON.parse(event.body ?? '{}'));
    if (!body.success) return badRequest('Invalid request body');
    if (!(await updateMovingoCard(uid, cardId, body.data))) return notFound('Card not found');
    return success({ cardId, ...body.data, ...(body.data.price !== undefined ? { priceConfirmed: true } : {}) });
  } catch (err) {
    console.error(err);
    return internalServerError(err);
  }
};
