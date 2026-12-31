/**
 * Fills every user's inbox from the trip engine, the same code that draws the trip log, so
 * the two can never disagree. Each station pair is read from Trafikverket once per run, however
 * many users share it.
 */
import { addDays, stockholmDate } from '../archive/dates.ts';
import { findCardForDate } from '../../domain/movingo.ts';
import { getDelays, getMovingoCards, getTripPicks } from '../../repository.ts';
import { getUserPushSubscriptions, writeUserDelays, type UserRoute } from '../../ingestion-repository.ts';
import { buildTripLog, withReturnTime, type Trip, type TripDay } from '../trips/trip-log.ts';
import { createLoader, findStation, loadTripDays } from '../trips/trip-source.ts';
import { createTripDeps } from '../trips/trip-service.ts';
import { delayMatchForTrip, isInboxTrip } from './delay-from-trip.ts';
import type { UserDelayMatch } from './DelayRecord.ts';

export interface SyncResult {
  routes: number;
  pairs: number;
  written: number;
  newlyClaimable: UserDelayMatch[];
  /** Trips behind `newlyClaimable` that the engine says pay out, so worth a push. */
  notify: { match: UserDelayMatch; trip: Trip }[];
}

const pairKey = (r: UserRoute) => [r.fromStation, r.toStation].sort().join('|');

/** Today and yesterday: yesterday's late evening trains settle after midnight. */
export function syncDates(now: Date): string[] {
  const today = stockholmDate(now);
  return [today, addDays(today, -1)];
}

export async function syncInbox(allRoutes: UserRoute[], now = new Date()): Promise<SyncResult> {
  const routes = allRoutes.map((r) => withReturnTime(r, allRoutes.filter((o) => o.userId === r.userId)));
  const { store, client, stations } = await createTripDeps();
  const loader = createLoader(store, client);
  const dates = syncDates(now);

  // Days per station pair, loaded from the first route's point of view (`from`).
  const daysByPair = new Map<string, Promise<{ from: string; days: TripDay[] }>>();
  for (const r of routes) {
    const key = pairKey(r);
    if (daysByPair.has(key)) continue;
    const from = findStation(r.fromStation, stations, r.fromStationUic);
    const to = findStation(r.toStation, stations, r.toStationUic);
    if (!from || !to) {
      console.warn(`[inbox] No Trafikverket station for ${r.fromStation} or ${r.toStation}, skipping`);
      daysByPair.set(key, Promise.resolve({ from: r.fromStation, days: [] }));
      continue;
    }
    daysByPair.set(key, loadTripDays(loader, from, to, dates, now).then((days) => ({ from: r.fromStation, days })));
  }

  const result: SyncResult = { routes: routes.length, pairs: daysByPair.size, written: 0, newlyClaimable: [], notify: [] };
  for (const r of routes) {
    const pair = await daysByPair.get(pairKey(r))!;
    if (pair.days.length === 0) continue;
    // A route between the same stations the other way round sees the directions swapped.
    const days = pair.from === r.fromStation ? pair.days : pair.days.map((d) => ({ ...d, out: d.back, back: d.out }));
    const [cards, delays, picks] = await Promise.all([getMovingoCards(r.userId), getDelays(r.userId), getTripPicks(r.userId, r.routeId)]);
    const log = buildTripLog({ route: r, days, cards, delays, picks, now });

    const trips = log.trips.filter(isInboxTrip);
    const matches = trips.map((t) => delayMatchForTrip(r.userId, r, t, findCardForDate(cards, t.date, t)));
    if (matches.length === 0) continue;
    const fresh = await writeUserDelays(matches);
    result.written += matches.length;
    result.newlyClaimable.push(...fresh);
    for (const m of fresh) {
      const trip = trips.find((t) => t.date === m.delay.date && t.train === m.delay.trainId && t.fromStation === m.delay.fromStation);
      if (trip?.verdict === 'paid') result.notify.push({ match: m, trip });
    }
  }
  return result;
}

/** Sends one push per newly claimable delay that pays, to every device of its user. */
export async function notifyClaimable(notify: SyncResult['notify']): Promise<number> {
  if (notify.length === 0 || !process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return 0;
  const { sendPushNotification, formatDelayNotification } = await import('../push/PushSender.ts');
  const { delayIdFor } = await import('./DelayRecord.ts');
  let sent = 0;
  for (const { match } of notify) {
    const subs = await getUserPushSubscriptions(match.userId);
    const notification = formatDelayNotification({
      delayId: delayIdFor(match),
      fromStation: match.delay.fromStation,
      toStation: match.delay.toStation,
      delayMinutes: match.delay.delayMinutes,
      cancelled: match.delay.cancelled,
      estimatedCompensation: match.estimatedCompensation,
    });
    for (const sub of subs) if (await sendPushNotification(sub, notification)) sent++;
  }
  return sent;
}
