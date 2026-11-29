import type { Operator } from './operator.ts';

/** Who processes a compensation claim. */
export type ClaimProviderId = 'sj' | 'malardalstrafik' | 'ul';

export const CLAIM_PROVIDER_NAMES: Record<ClaimProviderId, string> = {
  sj: 'SJ',
  malardalstrafik: 'Mälardalstrafik',
  ul: 'UL',
};

/**
 * Decides where a claim for a delayed train goes. Movingo holders claim with
 * Mälardalstrafik for Mälartåg trains (UL's Uppsala lines included, since UL sends
 * claims on tickets other than its own to Mälartåg) and with SJ for SJ trains.
 * SL pendeltåg between Uppsala and Arlanda runs on UL's fares, so those claims go to UL.
 * Trains with an unknown operator go to SJ, as all claims did before operators were tracked.
 */
export function claimProviderFor(operator: Operator | undefined): ClaimProviderId {
  if (operator === 'malartag') return 'malardalstrafik';
  if (operator === 'sl') return 'ul';
  return 'sj';
}
