import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { badRequest, internalServerError, success } from '../../utils/response.ts';
import { getStationByName } from '../../data/stations.ts';
import { addDays, stockholmDate } from '../archive/dates.ts';
import { createLoader, findStation, loadTripDays } from '../trips/trip-source.ts';
import { createTripDeps } from '../trips/trip-service.ts';
import { buildPairStats, type PairStats } from './route-stats.ts';

export const PAIR_STATS_DAYS = 30;
const TTL_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; stats: PairStats }>();

/**
 * GET /public/route-stats?from=Uppsala C&to=Stockholm C, no login: how often trains on the
 * pair paid out over the last 30 days, per departure, and roughly what that is worth a month.
 * Shown while adding a route, before we ask for anything else.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const { from, to } = event.queryStringParameters ?? {};
    const fromStation = from ? getStationByName(from) : undefined;
    const toStation = to ? getStationByName(to) : undefined;
    if (!fromStation || !toStation) return badRequest('from and to must be known stations');

    const now = new Date();
    // With the date in the key, no container shows yesterday's 30 days after midnight.
    const key = `${stockholmDate(now)}|${fromStation.name}|${toStation.name}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL_MS) return success(hit.stats);

    const { store, client, stations } = await createTripDeps();
    const a = findStation(fromStation.name, stations, fromStation.uic);
    const b = findStation(toStation.name, stations, toStation.uic);
    if (!a || !b) return badRequest(`No train data for ${fromStation.name} – ${toStation.name}`);

    const dates = Array.from({ length: PAIR_STATS_DAYS }, (_, i) => addDays(stockholmDate(now), -i - 1));
    const days = await loadTripDays(createLoader(store, client), a, b, dates, now);
    const stats = buildPairStats(days, [fromStation.name, toStation.name]);
    cache.set(key, { at: Date.now(), stats });
    return success(stats);
  } catch (error) {
    return internalServerError(error);
  }
};
