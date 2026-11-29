import { describe, expect, test } from 'bun:test';
import { normalizeOperator } from './operator.ts';
import { claimProviderFor } from './claims.ts';

describe('normalizeOperator', () => {
  test.each([
    ['SJ', 'sj'],
    ['sj', 'sj'],
    ['SJ AB', 'sj'],
    ['Mälartåg', 'malartag'],
    ['MALARTAG', 'malartag'],
    ['Mälardalstrafik', 'malartag'],
    ['Upptåget', 'malartag'],
    ['SL', 'sl'],
    ['SL Pendeltåg', 'sl'],
    ['Pendeltåg', 'sl'],
    ['SLL', 'unknown'],
    ['MTR', 'unknown'],
    ['', 'unknown'],
    [undefined, 'unknown'],
  ] as const)('%p → %p', (raw, expected) => {
    expect(normalizeOperator(raw)).toBe(expected);
  });
});

describe('claimProviderFor', () => {
  test('sends Mälartåg trains to Mälardalstrafik', () => {
    expect(claimProviderFor('malartag')).toBe('malardalstrafik');
  });

  test('sends SL pendeltåg (only tracked in UL\'s fare area) to UL', () => {
    expect(claimProviderFor('sl')).toBe('ul');
  });

  test('sends SJ and unknown trains to SJ', () => {
    expect(claimProviderFor('sj')).toBe('sj');
    expect(claimProviderFor('unknown')).toBe('sj');
    expect(claimProviderFor(undefined)).toBe('sj');
  });
});
