import { ArchiveStore, keys } from '../archive/archive-store.ts';
import { addDays, stockholmDate } from '../archive/dates.ts';
import { TrafikverketClient } from '../archive/trafikverket-client.ts';
import { getTrafikverketApiKey } from '../../config/secrets.ts';
import { dismissDelay, getDelays, getMovingoCards, getRoutes, getTripPicks, undismissDelay } from '../../repository.ts';
import { writeUserDelays } from '../../ingestion-repository.ts';
import { findCardForDate } from '../../domain/movingo.ts';
import type { Route } from '../../types.ts';
import { delayMatchForTrip } from '../inbox/delay-from-trip.ts';
import { buildTripLog, withReturnTime, type Trip, type TripDay, type TripLog } from './trip-log.ts';
import { createLoader, findStation, loadTripDays, type Station } from './trip-source.ts';

/** How far back the trip log reaches. */
export const TRIP_LOG_DAYS = 7;

export class RouteNotFoundError extends Error {}
export class StationNotFoundError extends Error {}

let stationsCache: Promise<Station[]> | undefined;

/** The archive, a live Trafikverket client when the key is set, and Trafikverket's station list. */
export async function createTripDeps() {
  const store = new ArchiveStore();
  const key = await getTrafikverketApiKey();
  stationsCache ??= store.getJson<Station[]>(keys.stations).then((s) => s ?? []);
  return { store, client: key ? new TrafikverketClient(key) : undefined, stations: await stationsCache };
}

export async function loadRoute(uid: string, routeId: string): Promise<Route> {
  const routes = await getRoutes(uid);
  const route = routes.find((r) => r.routeId === routeId);
  if (!route) throw new RouteNotFoundError(`No route ${routeId}`);
  return withReturnTime(route, routes);
}

/** The trip log for `dates`, or for the last TRIP_LOG_DAYS days when none are given. */
export async function loadTripLog(uid: string, route: Route, dates?: string[], now = new Date()): Promise<TripLog> {
  return (await loadTrips(uid, route, dates, now)).log;
}

/** The days of trains behind a trip log, and the log itself. */
export async function loadTrips(uid: string, route: Route, dates?: string[], now = new Date()): Promise<{ days: TripDay[]; log: TripLog }> {
  const { store, client, stations } = await createTripDeps();
  const from = findStation(route.fromStation, stations, route.fromStationUic);
  const to = findStation(route.toStation, stations, route.toStationUic);
  if (!from || !to) throw new StationNotFoundError(`Trafikverket has no station named ${!from ? route.fromStation : route.toStation}`);

  const today = stockholmDate(now);
  const wanted = dates ?? Array.from({ length: TRIP_LOG_DAYS }, (_, i) => addDays(today, -i));
  const [days, cards, delays, picks] = await Promise.all([
    loadTripDays(createLoader(store, client), from, to, wanted, now),
    getMovingoCards(uid),
    getDelays(uid),
    getTripPicks(uid, route.routeId),
  ]);
  return { days, log: buildTripLog({ route, days, cards, delays, picks, now }) };
}

const ignoreMissing = (err: unknown) => {
  if ((err as { name?: string }).name !== 'ConditionalCheckFailedException') throw err;
};

/**
 * Keeps the inbox in line with which train is the user's own after a pick changes:
 * the train that stopped being theirs leaves the inbox, and their train enters it when it
 * was late enough to claim. Claimed delays are never touched.
 */
export async function followPick(uid: string, route: Route, before: Trip[], after: Trip[]): Promise<void> {
  const nowMine = new Set(after.filter((t) => t.mine).map((t) => t.tripId));
  for (const t of before) {
    if (t.mine && !nowMine.has(t.tripId) && t.delayId && !t.claimed) await dismissDelay(uid, t.delayId).catch(ignoreMissing);
  }
  for (const t of after) {
    if (!t.mine || !t.final || !(t.cancelled || (t.delayMinutes ?? 0) >= 20)) continue;
    if (t.delayId) {
      if (!t.claimed) await undismissDelay(uid, t.delayId).catch(ignoreMissing);
    } else {
      await writeUserDelays([delayMatchForTrip(uid, route, t, findCardForDate(await getMovingoCards(uid), t.date, t))]);
    }
  }
}
