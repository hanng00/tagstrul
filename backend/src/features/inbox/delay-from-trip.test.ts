import { describe, expect, test } from 'bun:test';
import { delayMatchForTrip, isInboxTrip } from './delay-from-trip.ts';
import { delayIdFor } from './DelayRecord.ts';
import { delayIdFor as tripDelayId, type Trip } from '../trips/trip-log.ts';
import type { MovingoCard, Route } from '../../types.ts';

const route: Route = { routeId: 'r1', fromStation: 'Uppsala C', fromStationUic: 'U1', toStation: 'Stockholm C', toStationUic: 'S1', departureTime: '07:40' };
const card: MovingoCard = { cardId: 'c', movingoId: 'm', cardType: 'movingo-30', price: 2700, purchaseDate: '2026-11-01', expiryDate: '2026-12-01' };

const trip = (over: Partial<Trip> = {}): Trip => ({
  tripId: 't', routeId: 'r1', date: '2026-11-27', direction: 'back', fromStation: 'Stockholm C', toStation: 'Uppsala C',
  train: '850', product: 'Mälartåg', departurePlanned: '17:37', arrivalPlanned: '18:15', delayMinutes: 25, cancelled: false,
  final: true, mine: true, verdict: 'paid', rules: [], source: 'trafikverket', fetchedAt: '', ...over,
});

describe('delay records from the trip engine', () => {
  test('only your own late or cancelled trains go to the inbox', () => {
    expect(isInboxTrip(trip())).toBe(true);
    expect(isInboxTrip(trip({ mine: false }))).toBe(false);
    expect(isInboxTrip(trip({ delayMinutes: 0 }))).toBe(false);
    expect(isInboxTrip(trip({ delayMinutes: null, cancelled: true }))).toBe(true);
  });

  test('uses the same id as the trip log, with stations swapped on the way home', () => {
    const m = delayMatchForTrip('u', route, trip(), card);
    expect(delayIdFor(m)).toBe(tripDelayId('2026-11-27', '850', 'S1', 'U1'));
    expect(m).toMatchObject({ claimable: true, estimatedCompensation: 45, delay: { operator: 'malartag', scheduledDeparture: '17:37' } });
  });

  test('a forecast is never claimable, so it never pushes', () => {
    expect(delayMatchForTrip('u', route, trip({ final: false }), card).claimable).toBe(false);
  });
});
