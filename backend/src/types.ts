import type { Operator } from './domain/operator.ts';

export interface Route {
  routeId: string;
  fromStation: string;
  fromStationUic: string;
  toStation: string;
  toStationUic: string;
  departureTime?: string;
  /**
   * The watched time home, taken from the user's route the other way between the same
   * stations. Not stored: worked out when a route is read for the trip engine.
   */
  returnTime?: string;
  /** Rough hours the user leaves, [from, to). Any late train between them counts as theirs. */
  hours?: Hours;
  /** The hours of the route home. Worked out like returnTime. */
  returnHours?: Hours;
}

/** Whole hours, e.g. [16, 18] for between 16 and 18. */
export type Hours = [number, number];

export type MovingoCardType = 'movingo-30' | 'movingo-90' | 'movingo-year' | 'movingo-5-30';

export interface MovingoCard {
  cardId: string;
  movingoId: string;
  cardType: MovingoCardType;
  /** What the user paid for the whole card, in kr. */
  price: number;
  /** False when the app filled the price in by itself, so the user should check it. */
  priceConfirmed?: boolean;
  purchaseDate: string;
  expiryDate: string;
  /** The two stations the card covers. Missing on cards saved before we asked. */
  fromStation?: string;
  toStation?: string;
}

export interface Delay {
  delayId: string;
  routeId: string;
  fromStation: string;
  toStation: string;
  date: string;
  scheduledDeparture: string;
  delayMinutes: number;
  cancelled: boolean;
  estimatedCompensation: number;
  claimable: boolean;
  claimed: boolean;
  claimDeadline?: string;
  dismissed?: boolean;
  /** ISO timestamp when SJ announced the delay (from xodRemarks.editedDate) */
  announcedAt?: string;
  /** ISO timestamp when we first detected this delay */
  firstSeenAt?: string;
  /** Header/reason for the disruption from SJ */
  disruptionReason?: string;
  /** Who ran the train. Missing on delays recorded before operators were tracked. */
  operator?: Operator;
  /** True if announced >72h before departure — likely a scheduled change, not eligible for delay compensation */
  likelyScheduledChange?: boolean;
  /** For a cancelled train, how late the user got there. */
  arrivalDelayMinutes?: number;
  /** The user said they were on this train. */
  ridden?: boolean;
}

export interface Claim {
  claimId: string;
  delayId: string;
  fromStation: string;
  toStation: string;
  date: string;
  scheduledDeparture: string;
  delayMinutes: number;
  estimatedCompensation: number;
  status: 'submitted' | 'approved' | 'rejected';
  submittedAt: string;
  actualCompensation?: number;
  resolvedAt?: string;
}

export interface Profile {
  firstName?: string;
  lastName?: string;
  personalNumber?: string;
  email?: string;
  phone?: string;
  swishPhone?: string;
  onboardingComplete?: boolean;
}

export interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}
