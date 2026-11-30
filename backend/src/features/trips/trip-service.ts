import { ArchiveStore, keys } from '../archive/archive-store.ts';
import { addDays, stockholmDate } from '../archive/dates.ts';
import { TrafikverketClient } from '../archive/trafikverket-client.ts';
import { getTrafikverketApiKey } from '../../config/secrets.ts';
import { dismissDelay, getDelays, getMovingoCards, getRoutes, getTripPicks, undismissDelay } from '../../repository.ts';
import { writeUserDelays } from '../../ingestion-repository.ts';
import { estimateCompensation, isClaimable } from '../../domain/compensation.ts';
import { findCardForDate } from '../../domain/movingo.ts';
import { normalizeOperator } from '../../domain/operator.ts';
import type { Route } from '../../types.ts';
import type { UserDelayMatch } from '../ingestion/UserRouteMatcher.ts';
import { buildTripLog, type Trip, type TripLog } from './trip-log.ts';
import { createLoader, findStation, loadTripDays, type Station } from './trip-source.ts';

/** How far back the trip log reaches. */
export const TRIP_LOG_DAYS = 7;

export class RouteNotFoundError extends Error {}
export class StationNotFoundError extends Error {}

let stationsCache: Promise<Station[]> | undefined;

async function createDeps() {
  const store = new ArchiveStore();
  const key = await getTrafikverketApiKey();
  stationsCache ??= store.getJson<Station[]>(keys.stations).then((s) => s ?? []);
  return { store, client: key ? new TrafikverketClient(key) : undefined, stations: await stationsCache };
}

export async function loadRoute(uid: string, routeId: string): Promise<Route> {
  const route = (await getRoutes(uid)).find((r) => r.routeId === routeId);
  if (!route) throw new RouteNotFoundError(`No route ${routeId}`);
  return route;
}

/** The trip log for `dates`, or for the last TRIP_LOG_DAYS days when none are given. */
export async function loadTripLog(uid: string, route: Route, dates?: string[], now = new Date()): Promise<TripLog> {
  const { store, client, stations } = await createDeps();
  const from = findStation(route.fromStation, stations);
  const to = findStation(route.toStation, stations);
  if (!from || !to) throw new StationNotFoundError(`Trafikverket has no station named ${!from ? route.fromStation : route.toStation}`);

  const today = stockholmDate(now);
  const wanted = dates ?? Array.from({ length: TRIP_LOG_DAYS }, (_, i) => addDays(today, -i));
  const [days, cards, delays, picks] = await Promise.all([
    loadTripDays(createLoader(store, client), from, to, wanted, now),
    getMovingoCards(uid),
    getDelays(uid),
    getTripPicks(uid, route.routeId),
  ]);
  return buildTripLog({ route, days, cards, delays, picks, now });
}

const ignoreMissing = (err: unknown) => {
  if ((err as { name?: string }).name !== 'ConditionalCheckFailedException') throw err;
};

/**
 * Keeps the inbox in line with which train is the user's own after a pick changes:
 * the train that stopped being theirs leaves the inbox, and their train enters it when it
 * was late enough to claim. Claimed delays are never touched.
 */
export async function syncInbox(uid: string, route: Route, before: Trip[], after: Trip[]): Promise<void> {
  const nowMine = new Set(after.filter((t) => t.mine).map((t) => t.tripId));
  for (const t of before) {
    if (t.mine && !nowMine.has(t.tripId) && t.delayId && !t.claimed) await dismissDelay(uid, t.delayId).catch(ignoreMissing);
  }
  for (const t of after) {
    if (!t.mine || !t.final || !(t.cancelled || (t.delayMinutes ?? 0) >= 20)) continue;
    if (t.delayId) {
      if (!t.claimed) await undismissDelay(uid, t.delayId).catch(ignoreMissing);
    } else {
      await writeUserDelays([await delayMatchFor(uid, route, t)]);
    }
  }
}

async function delayMatchFor(uid: string, route: Route, t: Trip): Promise<UserDelayMatch> {
  const out = t.direction === 'out';
  const delayMinutes = t.delayMinutes ?? 0;
  const card = findCardForDate(await getMovingoCards(uid), t.date);
  return {
    userId: uid,
    routeId: route.routeId,
    delay: {
      trainId: t.train,
      fromStation: t.fromStation,
      toStation: t.toStation,
      date: t.date,
      scheduledDeparture: t.departurePlanned,
      actualDeparture: t.departureActual,
      delayMinutes,
      cancelled: t.cancelled,
      source: 'trafikverket',
      operator: normalizeOperator(t.product),
      disruptionReason: t.reason,
    },
    fromStationUic: out ? route.fromStationUic : route.toStationUic,
    toStationUic: out ? route.toStationUic : route.fromStationUic,
    estimatedCompensation: card ? estimateCompensation(delayMinutes, t.cancelled, card) : 0,
    claimable: isClaimable(delayMinutes, t.cancelled),
    likelyScheduledChange: false,
  };
}
