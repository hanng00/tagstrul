/*
 * "Inte än, fråga igen om en vecka" is kept on this device: the server has no field for it,
 * and asking again on another phone does no harm.
 */
const DAY = 86_400_000
const key = (claimId: string) => `tagstrul.snooze.${claimId}`

export const today = () => new Date().toISOString().slice(0, 10)

export function snoozedUntil(claimId: string): string | null {
  try {
    return localStorage.getItem(key(claimId))
  } catch {
    return null
  }
}

/** "Inte än": ask again in a week. */
export function snoozeClaim(claimId: string) {
  try {
    localStorage.setItem(key(claimId), new Date(Date.parse(today()) + 7 * DAY).toISOString().slice(0, 10))
  } catch {
    // Private mode: we ask again next time.
  }
}
