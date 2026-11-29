import type { ClaimPort } from '../ports/ClaimPort.ts';
import { ManualClaimRequiredError } from '../features/claims/errors.ts';

/**
 * UL handles claims for SL pendeltåg between Uppsala and Arlanda, where UL's fares apply.
 * UL's form has no API we file through yet, so every claim stops at `start` with an error
 * that tells the user to claim at UL. The web app then shows the trip details and a link.
 */
export class ULClaimAdapter implements ClaimPort {
  readonly id = 'ul' as const;

  private manual(): never {
    throw new ManualClaimRequiredError(
      'UL tar emot ansökan om förseningsersättning för SL pendeltåg mellan Uppsala och Arlanda. Ansök direkt hos UL.',
    );
  }

  async start(): Promise<{ session: string; eligible: boolean }> {
    return this.manual();
  }

  async submitContact(): Promise<{ session: string }> {
    return this.manual();
  }

  async submitPayment(): Promise<{ session: string; paymentRef: string }> {
    return this.manual();
  }

  async confirm(): Promise<{ confirmationId: string }> {
    return this.manual();
  }
}
