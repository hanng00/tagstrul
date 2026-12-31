import { describe, expect, test } from 'bun:test';
import { claimEstimate, estimateForTrip, findCardForDate, isPriceConfirmed } from './movingo.ts';
import type { MovingoCard } from '../types.ts';

const card = (cardId: string, purchaseDate: string, expiryDate: string): MovingoCard => ({
  cardId,
  movingoId: `m-${cardId}`,
  cardType: 'movingo-30',
  price: 2000,
  purchaseDate,
  expiryDate,
});

describe('findCardForDate', () => {
  const october = card('oct', '2026-10-01', '2026-10-30');
  const november = card('nov', '2026-10-31', '2026-11-29');

  test('picks the card valid on the trip date, even if it has expired since', () => {
    expect(findCardForDate([november, october], '2026-10-15')?.cardId).toBe('oct');
  });

  test('ignores cards bought after the trip', () => {
    expect(findCardForDate([november], '2026-10-15')).toBeUndefined();
  });

  test('includes the first and last day of the card', () => {
    expect(findCardForDate([november], '2026-10-31')?.cardId).toBe('nov');
    expect(findCardForDate([november], '2026-11-29')?.cardId).toBe('nov');
  });

  test('prefers the card that lasts longest when several overlap', () => {
    const renewed = card('renewed', '2026-11-20', '2026-12-19');
    expect(findCardForDate([november, renewed], '2026-11-25')?.cardId).toBe('renewed');
  });

  test("prefers the card for the trip's own stations, either way", () => {
    const uppsala = { ...november, cardId: 'u', fromStation: 'Uppsala C', toStation: 'Stockholm C' };
    const enkoping = { ...card('e', '2026-11-20', '2026-12-19'), fromStation: 'Enköping', toStation: 'Stockholm C' };
    expect(findCardForDate([uppsala, enkoping], '2026-11-25', { fromStation: 'Stockholm C', toStation: 'Uppsala C' })?.cardId).toBe('u');
    expect(findCardForDate([uppsala, enkoping], '2026-11-25', { fromStation: 'Bålsta', toStation: 'Stockholm C' })?.cardId).toBe('e');
  });

  test('leaves out a card for another stretch, but not one without stations', () => {
    const uppsala = { ...november, fromStation: 'Uppsala C', toStation: 'Stockholm C' };
    const trip = (fromStation: string, toStation: string) => ({ fromStation, toStation });
    expect(findCardForDate([uppsala], '2026-11-25', trip('Knivsta', 'Stockholm C'))?.cardId).toBe('nov');
    expect(findCardForDate([uppsala], '2026-11-25', trip('Enköping', 'Stockholm C'))).toBeUndefined();
    expect(findCardForDate([{ ...uppsala, fromStation: '', toStation: '' }], '2026-11-25', trip('Enköping', 'Stockholm C'))?.cardId).toBe('nov');
  });

  test('handles cards without a purchase date', () => {
    expect(findCardForDate([card('x', '', '2026-12-01')], '2026-11-01')?.cardId).toBe('x');
  });

  test('returns undefined with no cards', () => {
    expect(findCardForDate([], '2026-11-01')).toBeUndefined();
  });
});

describe('estimateForTrip', () => {
  const cheap = { ...card('nov', '2026-11-01', '2026-11-30'), price: 2550 };
  const dear = { ...card('dec', '2026-12-01', '2026-12-30'), price: 3600 };

  test('uses the price of the card that covered the trip, not the newest card', () => {
    expect(estimateForTrip([cheap, dear], '2026-11-10', 65, false)).toBe(85); // 2550 / 30
    expect(estimateForTrip([cheap, dear], '2026-12-10', 25, false)).toBe(60); // 3600 / 30 x 50 %
  });

  test('no card covers the day: a rough estimate from the newest card', () => {
    expect(estimateForTrip([cheap, dear], '2026-10-10', 65, false)).toBe(120);
  });

  test('nothing without a card, or under 20 minutes', () => {
    expect(estimateForTrip([], '2026-11-10', 65, false)).toBe(0);
    expect(estimateForTrip([cheap], '2026-11-10', 19, false)).toBe(0);
  });
});

describe('claimEstimate', () => {
  const nov = { ...card('nov', '2026-11-01', '2026-11-30'), price: 2550 };
  const claim = { fromStation: 'Uppsala C', toStation: 'Stockholm C', date: '2026-11-10', delayMinutes: 65, estimatedCompensation: 120, status: 'submitted' as const };

  test('a claim waiting for an answer follows the current price', () => {
    expect(claimEstimate(claim, false, [nov])).toBe(85);
  });

  test('a cancelled train counts in full', () => {
    expect(claimEstimate({ ...claim, delayMinutes: 0 }, true, [nov])).toBe(85);
  });

  test('an answered claim keeps its amount', () => {
    expect(claimEstimate({ ...claim, status: 'approved' }, false, [nov])).toBe(120);
    expect(claimEstimate({ ...claim, status: 'rejected' }, false, [nov])).toBe(120);
  });

  test('keeps its amount when the card is gone or the trip no longer adds up', () => {
    expect(claimEstimate(claim, false, [])).toBe(120);
    expect(claimEstimate({ ...claim, delayMinutes: 0 }, false, [nov])).toBe(120);
  });
});

describe('isPriceConfirmed', () => {
  test('the prices the app filled in by itself are not confirmed', () => {
    expect(isPriceConfirmed({ price: 3600 })).toBe(false);
    expect(isPriceConfirmed({ price: 36000 })).toBe(false);
  });
  test('any other price, or one the user saved, is', () => {
    expect(isPriceConfirmed({ price: 2560 })).toBe(true);
    expect(isPriceConfirmed({ price: 3600, priceConfirmed: true })).toBe(true);
  });
});
