import { formatKr, type TrainLike } from "@/ds"

/** A tip sent to a colleague, and how far they've come. `paidKr` once they got their money. */
export interface Tip {
  tipId: string
  name: string
  sentAt: string
  stage: "sent" | "opened" | "joined" | "claimed" | "paid"
  claimedKr?: number
  paidKr?: number
}

export const STAGES: Tip["stage"][] = ["sent", "opened", "joined", "claimed", "paid"]
export const STAGE_TEXT: Record<Tip["stage"], string> = {
  sent: "Skickat",
  opened: "Öppnade länken",
  joined: "Gick med",
  claimed: "Har krävt",
  paid: "Fick pengar",
}

export const tipsPaidKr = (tips: Tip[]) => tips.reduce((s, t) => s + (t.paidKr ?? 0), 0)

/** The text a tip sends: the train, how late, and what they can get. */
export const tipMessage = (t: TrainLike) =>
  `Sitter du på ${t.scheduledDeparture}-tåget? Det var ${t.cancelled ? "inställt" : `${t.delayMinutes} min sent`}, så du kan få ~${formatKr(t.estimatedCompensation ?? 0)} tillbaka på ditt Movingo. Tågstrul fyller i kravet åt dig:`

