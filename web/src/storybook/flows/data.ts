import { createContext, useContext } from "react"
import type { Claim, Delay, MovingoCard } from "@/types"

/**
 * Sample state for the clickable flows on /storybook. Everything lives in memory in one
 * phone frame, so claiming a trip moves it to "Mina krav", answering a payout fills the
 * wallet, and so on. Nothing reaches the API.
 */

export function isoDay(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

/** Train details the inbox doesn't carry yet but the claim flow shows. */
export interface ProtoDelay extends Delay {
  train: string
  product: string
  arrivalPlanned: string
  arrivalActual?: string
  reason?: string
}

export interface Watch {
  id: string
  direction: "out" | "back"
  from: string
  to: string
  time: string
  /** Minutes either side of `time` that count as "my train". 0 means only that departure. */
  window: number
  paused?: boolean
}

export interface ProtoClaim extends Claim {
  provider: string
  cardId: string
  /** When the provider usually has paid, so we know when to ask. */
  expectedBy: string
  /** "Fråga mig igen" snoozes the question. */
  snoozedUntil?: string
}

export const delays: ProtoDelay[] = [
  {
    delayId: "d1",
    routeId: "r1",
    fromStation: "Uppsala C",
    toStation: "Stockholm C",
    date: isoDay(-1),
    scheduledDeparture: "07:40",
    arrivalPlanned: "08:19",
    arrivalActual: "09:01",
    delayMinutes: 42,
    cancelled: false,
    estimatedCompensation: 85,
    claimable: true,
    claimed: false,
    claimDeadline: isoDay(4),
    operator: "malartag",
    train: "817",
    product: "Mälartåg",
    reason: "Signalfel vid Knivsta",
  },
  {
    delayId: "d2",
    routeId: "r2",
    fromStation: "Stockholm C",
    toStation: "Uppsala C",
    date: isoDay(-2),
    scheduledDeparture: "17:40",
    arrivalPlanned: "18:15",
    delayMinutes: 0,
    cancelled: true,
    estimatedCompensation: 170,
    claimable: true,
    claimed: false,
    claimDeadline: isoDay(60),
    operator: "malartag",
    train: "850",
    product: "Mälartåg",
    reason: "Fordonsfel",
  },
  {
    delayId: "d3",
    routeId: "r1",
    fromStation: "Uppsala C",
    toStation: "Stockholm C",
    date: isoDay(-3),
    scheduledDeparture: "07:40",
    arrivalPlanned: "08:19",
    arrivalActual: "08:43",
    delayMinutes: 24,
    cancelled: false,
    estimatedCompensation: 42,
    claimable: true,
    claimed: false,
    claimDeadline: isoDay(80),
    operator: "malartag",
    train: "817",
    product: "Mälartåg",
    reason: "Tågkö",
  },
]

export const claims: ProtoClaim[] = [
  {
    claimId: "c1",
    delayId: "d5",
    fromStation: "Uppsala C",
    toStation: "Stockholm C",
    date: isoDay(-19),
    scheduledDeparture: "07:40",
    delayMinutes: 65,
    estimatedCompensation: 170,
    status: "submitted",
    submittedAt: isoDay(-18),
    expectedBy: isoDay(-2),
    provider: "Mälardalstrafik",
    cardId: "m1",
  },
  {
    claimId: "c2",
    delayId: "d6",
    fromStation: "Stockholm C",
    toStation: "Uppsala C",
    date: isoDay(-6),
    scheduledDeparture: "17:40",
    delayMinutes: 31,
    estimatedCompensation: 85,
    status: "submitted",
    submittedAt: isoDay(-5),
    expectedBy: isoDay(9),
    provider: "Mälardalstrafik",
    cardId: "m1",
  },
  {
    claimId: "c3",
    delayId: "d7",
    fromStation: "Uppsala C",
    toStation: "Stockholm C",
    date: isoDay(-34),
    scheduledDeparture: "07:40",
    delayMinutes: 48,
    estimatedCompensation: 85,
    actualCompensation: 85,
    status: "approved",
    submittedAt: isoDay(-33),
    resolvedAt: isoDay(-20),
    expectedBy: isoDay(-19),
    provider: "Mälardalstrafik",
    cardId: "m0",
  },
]

export const cardsOnFile: MovingoCard[] = [
  {
    cardId: "m1",
    movingoId: "BWTF8E962",
    cardType: "movingo-30",
    price: 2650,
    purchaseDate: isoDay(-10),
    expiryDate: isoDay(20),
  },
  {
    cardId: "m0",
    movingoId: "KQ7P2M410",
    cardType: "movingo-30",
    price: 2650,
    purchaseDate: isoDay(-40),
    expiryDate: isoDay(-10),
  },
]

export const watches: Watch[] = [
  { id: "r1", direction: "out", from: "Uppsala C", to: "Stockholm C", time: "07:40", window: 30 },
  { id: "r2", direction: "back", from: "Stockholm C", to: "Uppsala C", time: "17:40", window: 30 },
]

export const profile = {
  firstName: "Hannes",
  lastName: "Pendlare",
  email: "hannes@example.com",
  swishPhone: "070-123 45 67",
}

export interface ProtoState {
  delays: ProtoDelay[]
  claims: ProtoClaim[]
  cards: MovingoCard[]
  watches: Watch[]
  received: number
}

export interface ProtoStore extends ProtoState {
  submitClaim: (delayId: string, cardId: string) => ProtoClaim
  answerClaim: (claimId: string, answer: { paid: number } | "rejected" | "snooze") => void
  addCard: (card: Omit<MovingoCard, "cardId">) => MovingoCard
  saveWatch: (watch: Watch) => void
  removeWatch: (id: string) => void
}

export const ProtoCtx = createContext<ProtoStore | null>(null)

export function useProto() {
  const store = useContext(ProtoCtx)
  if (!store) throw new Error("useProto outside ProtoProvider")
  return store
}

/** A claim needs an answer once the provider should have paid and the user hasn't snoozed it. */
export function needsAnswer(c: ProtoClaim) {
  const today = isoDay(0)
  return c.status === "submitted" && c.expectedBy <= today && (!c.snoozedUntil || c.snoozedUntil <= today)
}

export function cardValidOn(card: MovingoCard, date: string) {
  return card.purchaseDate <= date && date <= card.expiryDate
}

/** "07:10–08:10" for a departure watched ±window minutes. */
export function windowLabel(time: string, window: number) {
  if (window === 0) return time
  const [h, m] = time.split(":").map(Number)
  const fmt = (mins: number) => {
    const t = (mins + 1440) % 1440
    return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`
  }
  return `${fmt(h * 60 + m - window)}–${fmt(h * 60 + m + window)}`
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE", { weekday: "short", day: "numeric", month: "short" }).replace(/\.$/, "")
}
