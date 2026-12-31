import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { badRequest, internalServerError, success } from '../../utils/response.ts';
import { getStationByName } from '../../data/stations.ts';
import { addDays, isIsoDate, stockholmDate } from '../archive/dates.ts';
import { createLoader, findStation, loadTripDays } from '../trips/trip-source.ts';
import { createTripDeps } from '../trips/trip-service.ts';
import { buildDayTrains, cardTrains, ARCHIVE_START, type DayTrains } from './day-trains.ts';

/** The app asks for a week at a time. */
const MAX_DAYS = 7;
const TTL_MS = 5 * 60 * 1000;

export interface TrainsResponse {
  stations: [string, string];
  /** Days we have trains for. A day that is missing here has no data. */
  days: DayTrains[];
}

const cache = new Map<string, { at: number; body: TrainsResponse }>();

/**
 * GET /public/trains?from=Uppsala C&to=Stockholm C&start=2026-12-21&end=2026-12-27, no login:
 * every train both ways per day, with how late it was. Goes back as far as our archive, also past
 * what can still be claimed, so a month can be looked at. Days we have no trains for are left out.
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const { from, to, start, end } = event.queryStringParameters ?? {};
    const a = from ? getStationByName(from) : undefined;
    const b = to ? getStationByName(to) : undefined;
    if (!a || !b || a.name === b.name) return badRequest('from and to must be two known stations');
    if (!isIsoDate(start) || !isIsoDate(end) || start > end) return badRequest('start and end must be dates, in order');
    if (addDays(start, MAX_DAYS - 1) < end) return badRequest(`At most ${MAX_DAYS} days at a time`);

    const now = new Date();
    const today = stockholmDate(now);
    const dates: string[] = [];
    for (let d = start < ARCHIVE_START ? ARCHIVE_START : start; d <= end && d <= today; d = addDays(d, 1)) dates.push(d);

    const key = [today, a.name, b.name, start, end].join('|');
    const hit = cache.get(key);
    if (hit && now.getTime() - hit.at < TTL_MS) return cached(hit.body);

    const { store, client, stations } = await createTripDeps();
    const sa = findStation(a.name, stations, a.uic);
    const sb = findStation(b.name, stations, b.uic);
    if (!sa || !sb) return badRequest(`No train data for ${a.name} – ${b.name}`);

    const days = await loadTripDays(createLoader(store, client), sa, sb, dates, now);
    const body: TrainsResponse = { stations: [a.name, b.name], days: days.map((d) => buildDayTrains(cardTrains(d, sa, sb), now)) };
    cache.set(key, { at: now.getTime(), body });
    return cached(body);
  } catch (error) {
    return internalServerError(error);
  }
};

function cached(body: TrainsResponse): APIGatewayProxyResult {
  const res = success(body);
  return { ...res, headers: { ...res.headers, 'Cache-Control': 'public, max-age=300' } };
}
