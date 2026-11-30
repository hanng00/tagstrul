/**
 * Which train is "yours" when you watch a departure time.
 *
 * Only the departure closest to the watched time counts, and only when it leaves within an
 * hour of it. Counting every train within the hour would let one late train pay out for
 * someone who took the one before it. A user who rode another train says so in the app
 * ("Jag åkte med detta"), and that choice wins over this rule.
 */
export const WATCH_WINDOW_MINUTES = 60;

export function minutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return h * 60 + m;
}

/**
 * The index of the departure closest to `watched` ("HH:MM"), or -1 when none leaves within
 * the window. Ties go to the earlier train, the one the user would have had to be on time for.
 */
export function closestDeparture(departures: string[], watched: string | undefined): number {
  if (!watched) return -1;
  const target = minutesOfDay(watched);
  let best = -1;
  let bestDiff = Infinity;
  departures.forEach((time, i) => {
    const diff = Math.abs(minutesOfDay(time) - target);
    if (diff > WATCH_WINDOW_MINUTES) return;
    if (diff < bestDiff || (diff === bestDiff && best >= 0 && time < departures[best]!)) {
      best = i;
      bestDiff = diff;
    }
  });
  return best;
}
