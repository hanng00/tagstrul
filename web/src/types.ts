export interface Route {
  routeId: string
  fromStation: string
  fromStationUic?: string
  toStation: string
  toStationUic?: string
  departureTime?: string
  /** Rough hours they leave, [from, to). */
  hours?: [number, number]
}

export type MovingoCardType =
  | "movingo-30"
  | "movingo-90"
  | "movingo-year"
  | "movingo-5-30"

export interface MovingoCard {
  cardId: string
  movingoId: string
  cardType: MovingoCardType
  /** What the user paid for the whole card, in kr. */
  price: number
  /** False when we filled the price in ourselves, so the user should check it. */
  priceConfirmed?: boolean
  purchaseDate: string
  expiryDate: string
  /** The two stations the card covers. Missing on cards saved before we asked. */
  fromStation?: string
  toStation?: string
}

export interface Delay {
  delayId: string
  routeId: string
  fromStation: string
  toStation: string
  date: string
  scheduledDeparture: string
  delayMinutes: number
  cancelled: boolean
  estimatedCompensation: number
  claimable: boolean
  claimed: boolean
  claimDeadline?: string
  dismissed?: boolean
  /** ISO timestamp when SJ announced the delay */
  announcedAt?: string
  /** ISO timestamp when we first detected this delay */
  firstSeenAt?: string
  /** Header/reason for the disruption from SJ */
  disruptionReason?: string
  /** True if announced >72h before departure — likely a scheduled change */
  likelyScheduledChange?: boolean
  /** Who ran the train: "sj", "malartag" or "unknown". Missing on older delays. */
  operator?: string
  /** For a cancelled train, how late they got there. */
  arrivalDelayMinutes?: number
  /** They said they were on this train. */
  ridden?: boolean
}

/** One train on one day, from GET /public/trains. */
export interface DayTrain {
  train: string
  /** "out" goes from the first station asked for to the second. */
  dir: "out" | "back"
  /** HH:MM, local time. */
  dep: string
  arr: string
  arrived?: string
  /** Minutes late at arrival. For a cancelled train, how much later the next one got there. */
  late: number
  cancelled: boolean
  final: boolean
  pays: boolean
  operator: "malartag" | "sj" | "sl" | "unknown"
  product?: string
  reason?: string
  next?: { dep: string; arrived: string }
}

export interface TrainWeek {
  stations: [string, string]
  days: { date: string; trains: DayTrain[] }[]
}

export interface Claim {
  claimId: string
  delayId: string
  fromStation: string
  toStation: string
  date: string
  scheduledDeparture: string
  delayMinutes: number
  estimatedCompensation: number
  status: "submitted" | "approved" | "rejected"
  submittedAt: string
  actualCompensation?: number
  resolvedAt?: string
}

export interface Profile {
  firstName?: string
  lastName?: string
  personalNumber?: string
  email?: string
  phone?: string
  swishPhone?: string
  onboardingComplete?: boolean
}

export const MOVINGO_CARD_LABELS: Record<MovingoCardType, string> = {
  "movingo-30": "Movingo 30 dagar",
  "movingo-90": "Movingo 90 dagar",
  "movingo-year": "Movingo År",
  "movingo-5-30": "Movingo 5/30",
}

/**
 * Movingo ID validation (matches SJ's "9 or 10 characters" requirement)
 * Format: alphanumeric, 9-10 characters (e.g., "BWTF8E962")
 */
export const MOVINGO_ID_REGEX = /^[A-Za-z0-9]{9,10}$/

export function isValidMovingoId(id: string): boolean {
  return MOVINGO_ID_REGEX.test(id)
}

export function getMovingoIdError(id: string): string | null {
  if (!id.trim()) return "Movingo-nummer krävs"
  if (id.length < 9) return "Movingo-nummer måste vara minst 9 tecken"
  if (id.length > 10) return "Movingo-nummer får vara max 10 tecken"
  if (!MOVINGO_ID_REGEX.test(id)) return "Movingo-nummer får bara innehålla bokstäver och siffror"
  return null
}

/**
 * Trip transparency: every train on a user's commute, with the rules we judged it by.
 * This is the contract for GET /routes/{routeId}/trips; the backend computes verdicts and
 * rules so the app never re-implements them.
 */
export type TripVerdict =
  /** 20+ min late at arrival, or cancelled, on the user's own departure. */
  | "paid"
  /** The user's own train, 20+ min late or cancelled, but a rule stops the money (no card, wrong operator, deadline passed). */
  | "unpaid"
  /** 15–19 min late: close to the limit, no money. */
  | "near"
  | "onTime"
  /** Not arrived yet according to Trafikverket, so the delay may still change. */
  | "pending"
  /** Another train on the route, not the user's departure. */
  | "other"

export type TripRuleId = "watched" | "late" | "operator" | "notScheduledChange" | "card" | "deadline"

export interface TripRule {
  id: TripRuleId
  /** null when the rule was not checked, because an earlier one already failed. */
  passed: boolean | null
  label: string
  detail?: string
  /** A short figure shown at the end of the row, e.g. "42 min" or "28 d kvar". */
  value?: string
}

export interface TripCompensation {
  amount: number
  /** 50, 75 or 100. */
  percent: number
  tripPrice: number
  cardLabel: string
  cardPrice: number
  travelDays: number
}

export interface Trip {
  tripId: string
  routeId: string
  date: string
  direction: "out" | "back"
  fromStation: string
  toStation: string
  train: string
  product?: string
  /** HH:MM, local time. */
  departurePlanned: string
  departureActual?: string
  arrivalPlanned: string
  /** Observed, or Trafikverket's estimate while `final` is false. */
  arrivalActual?: string
  delayMinutes: number | null
  cancelled: boolean
  /** True once the arrival is observed (or the train cancelled), not estimated. */
  final: boolean
  /** Trafikverket's reason, e.g. "Signalfel". */
  reason?: string
  /** True for the user's own departure: the one closest to the time they watch, or the one they picked. */
  mine: boolean
  /** True when the user said they rode this train ("Jag åkte med detta"). */
  picked?: boolean
  verdict: TripVerdict
  rules: TripRule[]
  compensation?: TripCompensation
  /** Set when the trip is in the inbox, so the sheet can link to the claim. */
  delayId?: string
  claimed?: boolean
  source: "trafikverket"
  fetchedAt: string
}

export interface TripLog {
  routeId: string
  stations: [string, string]
  /** The departure times the user watches, per direction. */
  watched: { out?: string; back?: string }
  trips: Trip[]
}

/**
 * Route stats: how a commute has been running. Contract for GET /routes/{routeId}/stats.
 * Every number is a count of trains in the trip log.
 */
export interface RunBands {
  runs: number
  /** Up to 5 min late. */
  onTime: number
  /** 6–19 min late. */
  minor: number
  /** 20+ min late. */
  late: number
  cancelled: number
  unknown: number
  /** Median delay of the 20+ min late trains. */
  medianLateMinutes: number | null
}

export interface RouteStats {
  routeId: string
  stations: [string, string]
  since: string | null
  until: string | null
  days: number
  total: RunBands
  /** False below about 100 trains: show "too little data" instead of shares. */
  enoughData: boolean
  months: { month: string; out: RunBands; back: RunBands }[]
  byHour: { out: { hour: number; runs: number; paying: number }[]; back: { hour: number; runs: number; paying: number }[] }
  watched: {
    direction: "out" | "back"
    time?: string
    runs: number
    paying: number
    medianLateMinutes: number | null
    earned: number
  }[]
  source: "trafikverket"
}

/** How a station pair has been running, before anyone tracks it. GET /public/route-stats. */
export interface PairStats {
  stations: [string, string]
  since: string | null
  until: string | null
  days: number
  total: RunBands
  enoughData: boolean
  /** One entry per train in the timetable, with its most common departure time. */
  departures: { out: { time: string; runs: number; paying: number }[]; back: { time: string; runs: number; paying: number }[] }
  /** Roughly what a daily commuter got per month, on the reference card. */
  monthlyKr: number | null
  reference: { cardLabel: string; cardPrice: number; tripsPerMonth: number }
  source: "trafikverket"
}
