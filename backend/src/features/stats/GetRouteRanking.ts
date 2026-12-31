import type { APIGatewayProxyResult } from 'aws-lambda';
import { internalServerError, success } from '../../utils/response.ts';
import { getStationByName } from '../../data/stations.ts';
import { addDays, isFetchable, stockholmDate } from '../archive/dates.ts';
import { createLoader, findStation } from '../trips/trip-source.ts';
import { createTripDeps } from '../trips/trip-service.ts';
import { CLAIM_DAYS } from '../days/day-trains.ts';
import { createRanking, RANKED_ROUTES, type Pair, type RankedRoute } from './route-ranking.ts';

const TTL_MS = 60 * 60 * 1000;
/** Days read at the same time. Each is a few MB until it is counted. */
const AT_ONCE = 6;

export interface RankingResponse {
  /** How many days we have trains for. */
  days: number;
  routes: RankedRoute[];
}

let cache: { date: string; at: number; body: RankingResponse } | undefined;

/** GET /public/route-ranking, no login: which of the common routes were late most often on the days that can still be claimed. */
export const handler = async (): Promise<APIGatewayProxyResult> => {
  try {
    const now = new Date();
    const today = stockholmDate(now);
    if (cache?.date === today && now.getTime() - cache.at < TTL_MS) return cached(cache.body);

    const { store, client, stations } = await createTripDeps();
    const pairs = RANKED_ROUTES.flatMap(([from, to]): Pair[] => {
      const a = findStation(from, stations, getStationByName(from)?.uic);
      const b = findStation(to, stations, getStationByName(to)?.uic);
      return a && b ? [{ from, to, a, b }] : [];
    });
    const signatures = [...new Set(pairs.flatMap((p) => [p.a.signature, p.b.signature]))];
    const loader = createLoader(store, client, { keep: false });
    const ranking = createRanking(pairs);
    let days = 0;

    // Today and every day that can still be claimed, as in the app, so a route's own page says the same.
    const dates = Array.from({ length: CLAIM_DAYS + 1 }, (_, i) => addDays(today, -i));
    const worker = async () => {
      for (let date = dates.shift(); date; date = dates.shift()) {
        const live = isFetchable(date, now) ? await loader.live(signatures, date).catch(() => null) : null;
        const announcements = live ?? (await loader.archived(signatures, date));
        if (!announcements) continue;
        ranking.add(date, announcements, now);
        days++;
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));

    const body: RankingResponse = { days, routes: ranking.routes() };
    if (days) cache = { date: today, at: now.getTime(), body };
    return cached(body);
  } catch (error) {
    return internalServerError(error);
  }
};

function cached(body: RankingResponse): APIGatewayProxyResult {
  const res = success(body);
  // An empty answer is not worth remembering.
  return body.days ? { ...res, headers: { ...res.headers, 'Cache-Control': 'public, max-age=3600' } } : res;
}
