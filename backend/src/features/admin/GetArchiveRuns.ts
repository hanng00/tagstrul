import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { ArchiveStore, keys } from '../archive/archive-store.ts';
import { isIsoDate } from '../archive/dates.ts';
import { buildRuns, summarize } from '../archive/runs.ts';
import type { RawAnnouncement } from '../archive/trafikverket-client.ts';
import { isAdmin } from '../../utils/auth.ts';
import { badRequest, forbidden, internalServerError, notFound, success } from '../../utils/response.ts';

type Station = { signature: string; name: string };

function resolve(input: string, stations: Station[]): Station | undefined {
  const needle = input.trim().toLowerCase();
  return (
    stations.find((s) => s.signature.toLowerCase() === needle) ??
    stations.find((s) => s.name.toLowerCase() === needle) ??
    (stations.length === 0 ? { signature: input.trim(), name: input.trim() } : undefined)
  );
}

/**
 * GET /admin/archive/runs?date=&from=&to=: every train between two stations on a settled day,
 * with planned and actual times at both ends, plus the delay bands. Stations take a name
 * ("Uppsala C") or a Trafikverket signature ("U").
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!isAdmin(event as any)) return forbidden('Admin access required');

    const { date, from, to } = event.queryStringParameters ?? {};
    if (!isIsoDate(date) || !from || !to) return badRequest('date, from and to are required');

    const store = new ArchiveStore();
    const stations = (await store.getJson<Station[]>(keys.stations)) ?? [];
    const fromStation = resolve(from, stations);
    const toStation = resolve(to, stations);
    if (!fromStation) return badRequest(`Unknown station: ${from}`);
    if (!toStation) return badRequest(`Unknown station: ${to}`);

    const announcements = await store.getJsonl<RawAnnouncement>(keys.day(date));
    if (!announcements) return notFound(`${date} is not in the archive yet`);

    const runs = buildRuns(announcements, fromStation.signature, toStation.signature);
    return success({ date, from: fromStation, to: toStation, summary: summarize(runs), runs });
  } catch (error) {
    return internalServerError(error);
  }
};
