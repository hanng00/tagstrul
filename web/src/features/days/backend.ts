import type { Account } from "./account"
import type { Person } from "./state"
import type { Card, Commute, Train } from "./trains"

/** The part of the state that is saved as soon as it changes. */
export interface Kept {
  person: Person
  cards: Card[]
  commutes: Commute[]
  paid: Record<string, number>
  denied: Record<string, true>
}

/** What the day screens need from the outside world. Storybook has none, and only changes the state. */
export interface DaysBackend {
  sendCode(email: string): Promise<void>
  /** Null when an old account was confirmed first, and a second code is on its way. */
  verify(code: string): Promise<Account | null>
  signOut(): Promise<void>
  /**
   * Saves what differs from last time. On failure it throws, and `kept` says what is saved.
   * A guessed commute isn't saved until `sure`: when they claim a trip on it.
   */
  save(next: Kept, claimIds: Record<string, string>, sure?: boolean): Promise<void>
  kept(): Kept
  /** "I was on this train." Answers with the id of the delay to claim. */
  ride(t: Train, lateMinutes?: number): Promise<string>
  /** Files the claim with whoever ran the train. */
  claim(t: Train, person: Person, lateMinutes?: number): Promise<{ claimId?: string }>
  /** They sent the claim in themselves. */
  claimedByHand(t: Train, kr: number): Promise<{ claimId?: string }>
  dismiss(delayId: string): Promise<void>
  /** Asks for permission and turns notifications on or off. */
  notify(on: boolean): Promise<"on" | "off" | "blocked" | "unsupported">
  snooze(claimIds: string[]): void
  picked(t: Train): void
  /** A link to a page that opens on this train. */
  tipUrl(t: Train): string
}
