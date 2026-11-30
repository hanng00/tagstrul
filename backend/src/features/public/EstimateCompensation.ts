import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { z } from 'zod';
import { addDays, stockholmDate } from '../archive/dates.ts';
import { createLoader, findStation, loadTripDays } from '../trips/trip-source.ts';
import { createTripDeps } from '../trips/trip-service.ts';
import { compensationTier, isClaimable, type MovingoCard } from '../../domain/compensation.ts';
import { success, badRequest, internalServerError } from '../../utils/response.ts';
import { getStationByName } from '../../data/stations.ts';

const PRICIEST_MOVINGO: MovingoCard = {
  cardId: 'estimate',
  cardType: 'movingo-year',
  price: 27900,
  purchaseDate: '2025-01-08',
  expiryDate: '2026-01-08',
};

const TRAVEL_DAYS = 365;
const AVG_TRIP_PRICE = PRICIEST_MOVINGO.price / TRAVEL_DAYS;

const schema = z.object({
  fromStation: z.string().min(1),
  toStation: z.string().min(1),
});

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const body = schema.safeParse(JSON.parse(event.body ?? '{}'));
    if (!body.success) return badRequest(body.error.message);

    const fromStation = getStationByName(body.data.fromStation);
    const toStation = getStationByName(body.data.toStation);

    if (!fromStation) return badRequest(`Unknown station: ${body.data.fromStation}`);
    if (!toStation) return badRequest(`Unknown station: ${body.data.toStation}`);

    // Every train both ways over the last week, from Trafikverket and the train archive.
    const { store, client, stations } = await createTripDeps();
    const from = findStation(fromStation.name, stations, fromStation.uic);
    const to = findStation(toStation.name, stations, toStation.uic);
    if (!from || !to) return badRequest(`No train data for ${fromStation.name} – ${toStation.name}`);
    const now = new Date();
    const dates = Array.from({ length: 7 }, (_, i) => addDays(stockholmDate(now), -i));
    const days = await loadTripDays(createLoader(store, client), from, to, dates, now);
    const runs = days.flatMap((d) => [...d.out, ...d.back]).filter((r) => r.final);

    const delays = runs
      .filter((r) => r.cancelled || (r.delayMinutes ?? 0) > 0)
      .map((r) => ({ delayMinutes: Math.max(0, r.delayMinutes ?? 0), cancelled: r.cancelled }));
    const claimableDelays = delays.filter((d) => isClaimable(d.delayMinutes, d.cancelled));

    const totalCompensation = claimableDelays.reduce((sum, d) => {
      const tier = compensationTier(d.delayMinutes, d.cancelled);
      return sum + Math.round(AVG_TRIP_PRICE * tier);
    }, 0);

    return success({
      fromStation: fromStation.name,
      toStation: toStation.name,
      days: days.length,
      totalDelays: delays.length,
      claimableDelays: claimableDelays.length,
      estimatedCompensation: totalCompensation,
    });
  } catch (error) {
    return internalServerError(error);
  }
};
