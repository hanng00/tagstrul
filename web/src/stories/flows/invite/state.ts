import { createContext, useContext } from "react"
import type { Delay } from "@/types"
import { isoDay, sampleTips, type Tip } from "../../mocks/db"

/** Today's late train that both of them were on. */
export const sharedTrain: Delay = {
  delayId: "invite-817",
  routeId: "",
  fromStation: "Uppsala C",
  toStation: "Stockholm C",
  date: isoDay(0),
  scheduledDeparture: "07:40",
  delayMinutes: 42,
  cancelled: false,
  estimatedCompensation: 85,
  claimable: true,
  claimed: false,
  claimDeadline: isoDay(90),
  operator: "malartag",
  disruptionReason: "Signalfel vid Knivsta",
}

export const inviter = "Hannes"
export const invitee = "Sara"
export const inviteeContact = "Sara Lind"
export const inviteLink = "tagstrul.se/i/hannes-817"

/**
 * How far the invite has come, shared by both phones. Each phone moves it forward as the
 * person on it does something, and the other phone reacts.
 */
export type Stage =
  | "notified" // Hannes has the delay notification
  | "inviting" // Hannes is on Tipsa en kollega
  | "sent" // the text has reached Sara
  | "opened" // Sara opened the link
  | "signingUp" // Sara is logging in and setting up
  | "joined" // Sara has the commute saved, so the trip shows up
  | "claimed" // Sara has sent the claim

export const stages: Stage[] = ["notified", "inviting", "sent", "opened", "signingUp", "joined", "claimed"]

export interface InviteState {
  stage: Stage
  reach: (s: Stage) => void
}

export const InviteCtx = createContext<InviteState>({ stage: "notified", reach: () => {} })
export const useInvite = () => useContext(InviteCtx)

export const atLeast = (stage: Stage, s: Stage) => stages.indexOf(stage) >= stages.indexOf(s)

/** Hannes's tips as his Tipsa screen shows them: earlier ones, and Sara's as it moves along. */
export function invitersTips(stage: Stage): { tips: Tip[]; sara?: Tip } {
  const earlier = sampleTips.filter((t) => t.name !== invitee)
  if (!atLeast(stage, "sent")) return { tips: earlier }
  const tipStage: Tip["stage"] = atLeast(stage, "claimed") ? "claimed" : atLeast(stage, "joined") ? "joined" : atLeast(stage, "opened") ? "opened" : "sent"
  const sara: Tip = {
    tipId: "invite",
    name: invitee,
    sentAt: isoDay(0),
    stage: tipStage,
    claimedKr: tipStage === "claimed" ? sharedTrain.estimatedCompensation : undefined,
  }
  return { tips: [sara, ...earlier], sara }
}
