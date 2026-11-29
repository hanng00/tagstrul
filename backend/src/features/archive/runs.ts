import type { RawAnnouncement } from './trafikverket-client.ts';

/** One train between two stations on one day, built from archived announcements. */
export interface TrainRun {
  train: string;
  product?: string;
  owner?: string;
  departurePlanned: string;
  departureActual?: string;
  departureEstimated?: string;
  arrivalPlanned: string;
  arrivalActual?: string;
  arrivalEstimated?: string;
  /** Minutes late at arrival (negative when early). Null when neither an actual nor an estimate exists. */
  delayMinutes: number | null;
  cancelled: boolean;
  /** True when the arrival time is a real observation (or the train was cancelled), not an estimate. */
  final: boolean;
  deviations: string[];
}

export interface RunSummary {
  runs: number;
  onTime: number;
  minor: number;
  late: number;
  cancelled: number;
  unknown: number;
  /** Median delay of the trains that were 20+ minutes late. */
  medianLateMinutes: number | null;
}

/**
 * Identifies one train run across stations. Train numbers are not unique on their own:
 * on 27 Nov 2026 SJ InterCity 20 and a Snälltåget night train numbered 20 both reached
 * Uppsala. Trafikverket's OperationalTransportIdentifiers tell them apart; when missing we
 * fall back to number, service day and information owner.
 */
export function runKey(a: RawAnnouncement): string {
  const oti = a.OperationalTransportIdentifiers?.[0];
  if (oti?.Core && oti.StartDate) return `${oti.Company ?? ''}|${oti.Core}|${oti.Variant ?? ''}|${oti.StartDate.slice(0, 10)}`;
  const day = (a.ScheduledDepartureDateTime ?? a.AdvertisedTimeAtLocation).slice(0, 10);
  return `${a.AdvertisedTrainIdent}|${day}|${a.InformationOwner ?? ''}`;
}

function minutesBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 60000);
}

export function buildRuns(announcements: RawAnnouncement[], from: string, to: string): TrainRun[] {
  const arrivals = new Map<string, RawAnnouncement[]>();
  for (const a of announcements) {
    if (a.LocationSignature !== to || a.ActivityType !== 'Ankomst' || a.Deleted) continue;
    const key = runKey(a);
    arrivals.set(key, [...(arrivals.get(key) ?? []), a]);
  }

  const runs: TrainRun[] = [];
  for (const dep of announcements) {
    if (dep.LocationSignature !== from || dep.ActivityType !== 'Avgang' || dep.Deleted) continue;
    const arr = (arrivals.get(runKey(dep)) ?? [])
      .filter((a) => Date.parse(a.AdvertisedTimeAtLocation) > Date.parse(dep.AdvertisedTimeAtLocation))
      .sort((a, b) => Date.parse(a.AdvertisedTimeAtLocation) - Date.parse(b.AdvertisedTimeAtLocation))[0];
    if (!arr) continue;

    const cancelled = Boolean(dep.Canceled || arr.Canceled);
    const observed = arr.TimeAtLocation ?? arr.EstimatedTimeAtLocation;
    runs.push({
      train: dep.AdvertisedTrainIdent,
      product: dep.ProductInformation?.[0]?.Description,
      owner: dep.InformationOwner,
      departurePlanned: dep.AdvertisedTimeAtLocation,
      departureActual: dep.TimeAtLocation,
      departureEstimated: dep.EstimatedTimeAtLocation,
      arrivalPlanned: arr.AdvertisedTimeAtLocation,
      arrivalActual: arr.TimeAtLocation,
      arrivalEstimated: arr.EstimatedTimeAtLocation,
      delayMinutes: observed && !cancelled ? minutesBetween(arr.AdvertisedTimeAtLocation, observed) : null,
      cancelled,
      final: cancelled || Boolean(arr.TimeAtLocation),
      deviations: [...new Set([...(dep.Deviation ?? []), ...(arr.Deviation ?? [])].map((d) => d.Description).filter((d): d is string => Boolean(d)))],
    });
  }
  return runs.sort((a, b) => a.departurePlanned.localeCompare(b.departurePlanned));
}

/** Bands that match the compensation rules: up to 5 min is on time, 20+ pays out. */
export function summarize(runs: TrainRun[]): RunSummary {
  const lateDelays: number[] = [];
  const summary: RunSummary = { runs: runs.length, onTime: 0, minor: 0, late: 0, cancelled: 0, unknown: 0, medianLateMinutes: null };
  for (const r of runs) {
    if (r.cancelled) summary.cancelled++;
    else if (r.delayMinutes === null) summary.unknown++;
    else if (r.delayMinutes >= 20) {
      summary.late++;
      lateDelays.push(r.delayMinutes);
    } else if (r.delayMinutes > 5) summary.minor++;
    else summary.onTime++;
  }
  if (lateDelays.length > 0) {
    lateDelays.sort((a, b) => a - b);
    const mid = Math.floor(lateDelays.length / 2);
    summary.medianLateMinutes = lateDelays.length % 2 ? lateDelays[mid]! : Math.round((lateDelays[mid - 1]! + lateDelays[mid]!) / 2);
  }
  return summary;
}
