import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { getDelay, getRoutes, userId } from '../../repository.ts';
import { writeUserDelays } from '../../ingestion-repository.ts';
import { badRequest, conflict, internalServerError, notFound, success } from '../../utils/response.ts';
import { getStationByName } from '../../data/stations.ts';
import { claimProviderFor } from '../../domain/claims.ts';
import { addDays, isIsoDate, stockholmDate } from '../archive/dates.ts';
import { delayIdFor } from '../inbox/DelayRecord.ts';
import { createLoader, findStation, loadTripDays } from '../trips/trip-source.ts';
import { createTripDeps } from '../trips/trip-service.ts';
import { CLAIM_DAYS, cardTrains } from './day-trains.ts';
import { rideMatch } from './ride.ts';

const schema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  date: z.string().refine(isIsoDate),
  train: z.string().min(1),
  /** HH:MM, planned departure. */
  departure: z.string().regex(/^\d{2}:\d{2}$/),
  /** For a cancelled train, when they got there on something else than the next one. */
  lateMinutes: z.union([z.literal(20), z.literal(40), z.literal(60)]).optional(),
});

/**
 * POST /rides: "I was on this train". Any late train in the claim window becomes a delay the
 * user can claim, whether or not it is on one of their commutes. Answers with the delay's id,
 * which the claim steps take. Saying it again changes nothing, except `lateMinutes`.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const uid = userId(event as any);
    const body = schema.safeParse(JSON.parse(event.body ?? '{}'));
    if (!body.success) return badRequest(body.error.message);
    const { date, train, departure, lateMinutes } = body.data;
    const from = getStationByName(body.data.from);
    const to = getStationByName(body.data.to);
    if (!from || !to) return badRequest('from and to must be known stations');

    const now = new Date();
    const today = stockholmDate(now);
    if (date > today || date < addDays(today, -CLAIM_DAYS)) return badRequest(`Only trips from the last ${CLAIM_DAYS} days can be claimed`);

    const { store, client, stations } = await createTripDeps();
    const a = findStation(from.name, stations, from.uic);
    const b = findStation(to.name, stations, to.uic);
    if (!a || !b) return badRequest(`No train data for ${from.name} – ${to.name}`);
    const [[day], routes] = await Promise.all([loadTripDays(createLoader(store, client), a, b, [date], now), getRoutes(uid)]);

    const match = rideMatch({ uid, from, to, date, train, departure, lateMinutes, runs: day ? cardTrains(day, a, b).out : [], routes });
    if (match === 'missing') return notFound(`No train ${train} at ${departure} on ${date}`);
    if (match === 'not-late') return badRequest('The train was not late enough, or has not arrived yet');

    const delayId = delayIdFor(match);
    if ((await getDelay(uid, delayId))?.claimed) return conflict('Already claimed');
    await writeUserDelays([match]);
    const saved = await getDelay(uid, delayId);
    return success({
      delayId,
      estimatedCompensation: saved?.estimatedCompensation ?? 0,
      operator: match.delay.operator,
      provider: claimProviderFor(match.delay.operator),
    });
  } catch (error) {
    console.error('[PostRide] Error:', error);
    return internalServerError(error);
  }
};
