/**
 * Composition root: the one place that picks concrete adapters for each port.
 * Handlers ask here for an adapter, and the domain never imports an adapter.
 */
import type { ClaimPort } from '../ports/ClaimPort.ts';
import type { ClaimProviderId } from '../domain/claims.ts';
import { SJClaimAdapter } from './SJClaimAdapter.ts';
import { MalardalstrafikClaimAdapter } from './MalardalstrafikClaimAdapter.ts';
import { ULClaimAdapter } from './ULClaimAdapter.ts';

const claimAdapters: Record<ClaimProviderId, () => ClaimPort> = {
  sj: () => new SJClaimAdapter(),
  malardalstrafik: () => new MalardalstrafikClaimAdapter(),
  ul: () => new ULClaimAdapter(),
};

export function claimAdapterFor(provider: ClaimProviderId): ClaimPort {
  return claimAdapters[provider]();
}
