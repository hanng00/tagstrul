import { estimateCompensation, isClaimable } from '../../domain/compensation.ts';
import { payingDelay } from '../../domain/movingo.ts';
import { normalizeOperator } from '../../domain/operator.ts';
import type { MovingoCard, Route } from '../../types.ts';
import type { Trip } from '../trips/trip-log.ts';
import type { UserDelayMatch } from './DelayRecord.ts';

/** True for a trip that belongs in the inbox: the user's own train, late or cancelled. */
export function isInboxTrip(t: Trip): boolean {
  return t.mine && (t.cancelled ? cancelledPays(t) : (t.delayMinutes ?? 0) > 0);
}

/** A cancelled train pays unless we know the next one got there less than 20 minutes later. */
const cancelledPays = (t: Trip) => (t.arrivalDelayMinutes ?? 60) >= 20;

/** The delay record for one of the user's own trips, as the trip engine judged it. */
export function delayMatchForTrip(uid: string, route: Route, t: Trip, card: MovingoCard | undefined): UserDelayMatch {
  const out = t.direction === 'out';
  const delayMinutes = Math.max(0, t.delayMinutes ?? 0);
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
      arrivalDelayMinutes: t.arrivalDelayMinutes,
    },
    fromStationUic: out ? route.fromStationUic : route.toStationUic,
    toStationUic: out ? route.toStationUic : route.fromStationUic,
    estimatedCompensation: card ? estimateCompensation(...payingDelay({ delayMinutes, cancelled: t.cancelled, arrivalDelayMinutes: t.arrivalDelayMinutes }), card) : 0,
    // Claimable only once the train has arrived, so a forecast never triggers a push.
    claimable: t.final && (t.cancelled ? cancelledPays(t) : isClaimable(delayMinutes, false)),
    likelyScheduledChange: t.rules.some((r) => r.id === 'notScheduledChange' && r.passed === false),
  };
}
