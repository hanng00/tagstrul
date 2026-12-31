import type { Route } from '../../types.ts';
import type { TrainRun } from '../archive/runs.ts';
import type { UserDelayMatch } from '../inbox/DelayRecord.ts';
import { addDays } from '../archive/dates.ts';
import { CLAIM_DAYS, lateness, operatorOf } from './day-trains.ts';

interface RideInput {
  uid: string;
  from: { name: string; uic: string };
  to: { name: string; uic: string };
  date: string;
  train: string;
  departure: string;
  /** The user's own word on how late they got there, for a cancelled train. */
  lateMinutes?: number;
  /** That day's trains in the direction they rode. */
  runs: TrainRun[];
  routes: Route[];
}

/** The delay record for a train the user says they rode, or why there is none. */
export function rideMatch(i: RideInput): UserDelayMatch | 'missing' | 'not-late' {
  const run = i.runs.find((r) => r.train === i.train && r.departurePlanned.slice(11, 16) === i.departure);
  if (!run) return 'missing';
  const { late, final } = lateness(i.runs, run);
  const operator = operatorOf(run);
  // Trains with an operator we don't know are ones a Movingo card isn't valid on.
  if (!final || late < 20 || operator === 'unknown') return 'not-late';

  const ends = [i.from.name, i.to.name];
  const same = i.routes.find((r) => r.fromStation === ends[0] && r.toStation === ends[1]);
  const reverse = i.routes.find((r) => r.fromStation === ends[1] && r.toStation === ends[0]);
  return {
    userId: i.uid,
    routeId: (same ?? reverse)?.routeId ?? '',
    fromStationUic: i.from.uic,
    toStationUic: i.to.uic,
    // Worked out from the card when read, so nothing here depends on having one yet.
    estimatedCompensation: 0,
    claimable: true,
    likelyScheduledChange: false,
    claimDeadline: addDays(i.date, CLAIM_DAYS),
    ride: true,
    delay: {
      trainId: run.train,
      fromStation: i.from.name,
      toStation: i.to.name,
      date: i.date,
      scheduledDeparture: i.departure,
      actualDeparture: run.departureActual?.slice(11, 16),
      delayMinutes: run.cancelled ? 0 : late,
      cancelled: run.cancelled,
      arrivalDelayMinutes: run.cancelled ? (i.lateMinutes ?? late) : undefined,
      source: 'trafikverket',
      operator,
      disruptionReason: run.deviations[0],
    },
  };
}
