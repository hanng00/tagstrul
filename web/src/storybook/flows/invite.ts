import { useEffect, useRef, useState } from "react"
import { isoDay, type ProtoDelay } from "./data"

/**
 * What an invite link carries: who sent it and, when they picked one, the very train the
 * friend is sitting on. On /storybook the inviter and invitee frames sit side by side and
 * talk over a BroadcastChannel, so changing the invite on the left updates the right.
 */

export interface LiveTrain extends ProtoDelay {
  /** Still running: arrival is Trafikverket's estimate. */
  live: boolean
}

export const liveTrains: LiveTrain[] = [
  {
    delayId: "live-817",
    routeId: "r1",
    fromStation: "Uppsala C",
    toStation: "Stockholm C",
    date: isoDay(0),
    scheduledDeparture: "07:40",
    arrivalPlanned: "08:19",
    arrivalActual: "09:01",
    delayMinutes: 42,
    cancelled: false,
    estimatedCompensation: 85,
    claimable: true,
    claimed: false,
    operator: "malartag",
    train: "817",
    product: "Mälartåg",
    reason: "Signalfel vid Knivsta",
    live: true,
  },
  {
    delayId: "live-10963",
    routeId: "r1",
    fromStation: "Uppsala C",
    toStation: "Stockholm C",
    date: isoDay(0),
    scheduledDeparture: "07:30",
    arrivalPlanned: "08:07",
    arrivalActual: "08:34",
    delayMinutes: 27,
    cancelled: false,
    estimatedCompensation: 42,
    claimable: true,
    claimed: false,
    operator: "malartag",
    train: "10963",
    product: "Mälartåg",
    reason: "Signalfel vid Knivsta",
    live: true,
  },
]

export interface Invite {
  from: string
  trainId: string | null
  showAmount: boolean
  received: number
  message: string
}

export const defaultInvite: Invite = {
  from: "Hannes",
  trainId: "live-817",
  showAmount: true,
  received: 1240,
  message: "",
}

export function inviteMessage(i: Invite) {
  const t = liveTrains.find((x) => x.delayId === i.trainId)
  if (t) {
    return `Sitter du på ${t.scheduledDeparture}-tåget? Det är ${t.delayMinutes} min sen, då får du ~${t.estimatedCompensation} kr tillbaka på ditt Movingo. Tågstrul fixar kravet åt dig på en minut:`
  }
  return "Du pendlar väl med Movingo? Tågstrul kollar varje tåg du tar och kräver pengarna åt dig när det är sent:"
}

export function inviteLink(i: Invite) {
  const t = liveTrains.find((x) => x.delayId === i.trainId)
  return `tagstrul.se/i/${i.from.toLowerCase()}${t ? `-${t.train}` : ""}`
}

const CHANNEL = "tagstrul-invite"

/** Shared invite state between the two invite frames on /storybook. */
export function useInvite(role: "inviter" | "invitee") {
  const [invite, setInvite] = useState<Invite>(defaultInvite)
  const channel = useRef<BroadcastChannel | null>(null)
  const latest = useRef(invite)

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return
    const ch = new BroadcastChannel(CHANNEL)
    channel.current = ch
    ch.onmessage = (e) => {
      if (e.data?.type === "invite" && role === "invitee") setInvite(e.data.invite)
      if (e.data?.type === "hello" && role === "inviter") ch.postMessage({ type: "invite", invite: latest.current })
    }
    if (role === "invitee") ch.postMessage({ type: "hello" })
    return () => {
      ch.close()
      channel.current = null
    }
  }, [role])

  function update(i: Invite) {
    latest.current = i
    setInvite(i)
    channel.current?.postMessage({ type: "invite", invite: i })
  }
  return [invite, update] as const
}
