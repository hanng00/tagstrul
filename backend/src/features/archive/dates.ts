/** Calendar helpers for Swedish service days. Dates are plain YYYY-MM-DD strings. */

const STOCKHOLM = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Stockholm',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in Sweden, e.g. "2026-11-29". */
export function stockholmDate(now: Date = new Date()): string {
  return STOCKHOLM.format(now);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/**
 * Trafikverket only answers for roughly the last three days (checked 29 Nov 2026: the 26th
 * was there, the 25th was empty). Anything older can never be fetched again.
 */
export const TRAFIKVERKET_RETENTION_DAYS = 3;

export function oldestFetchableDate(now: Date = new Date()): string {
  return addDays(stockholmDate(now), -TRAFIKVERKET_RETENTION_DAYS);
}

export function isFetchable(date: string, now: Date = new Date()): boolean {
  return date >= oldestFetchableDate(now) && date <= stockholmDate(now);
}
