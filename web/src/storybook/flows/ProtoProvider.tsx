import { useState, type ReactNode } from "react"
import { cardsOnFile, claims, delays, isoDay, ProtoCtx, watches, type ProtoClaim, type ProtoState, type ProtoStore } from "./data"

export function ProtoProvider({ noCards, children }: { noCards?: boolean; children: ReactNode }) {
  const [state, setState] = useState<ProtoState>(() => ({
    delays,
    claims,
    cards: noCards ? [] : cardsOnFile,
    watches,
    received: 1240,
  }))

  const store: ProtoStore = {
    ...state,
    submitClaim(delayId, cardId) {
      const d = state.delays.find((x) => x.delayId === delayId)!
      const claim: ProtoClaim = {
        claimId: `new-${delayId}`,
        delayId,
        fromStation: d.fromStation,
        toStation: d.toStation,
        date: d.date,
        scheduledDeparture: d.scheduledDeparture,
        delayMinutes: d.delayMinutes,
        estimatedCompensation: d.estimatedCompensation,
        status: "submitted",
        submittedAt: isoDay(0),
        expectedBy: isoDay(14),
        provider: "Mälardalstrafik",
        cardId,
      }
      setState((s) => ({
        ...s,
        delays: s.delays.map((x) => (x.delayId === delayId ? { ...x, claimed: true } : x)),
        claims: [claim, ...s.claims],
      }))
      return claim
    },
    answerClaim(claimId, answer) {
      setState((s) => {
        let received = s.received
        const claims = s.claims.map((c) => {
          if (c.claimId !== claimId) return c
          if (answer === "snooze") return { ...c, snoozedUntil: isoDay(7) }
          if (answer === "rejected") return { ...c, status: "rejected" as const, resolvedAt: isoDay(0) }
          received += answer.paid
          return { ...c, status: "approved" as const, actualCompensation: answer.paid, resolvedAt: isoDay(0) }
        })
        return { ...s, claims, received }
      })
    },
    addCard(card) {
      const full = { ...card, cardId: `m-new-${state.cards.length}` }
      setState((s) => ({ ...s, cards: [full, ...s.cards] }))
      return full
    },
    saveWatch(watch) {
      setState((s) => ({
        ...s,
        watches: s.watches.some((w) => w.id === watch.id)
          ? s.watches.map((w) => (w.id === watch.id ? watch : w))
          : [...s.watches, watch],
      }))
    },
    removeWatch(id) {
      setState((s) => ({ ...s, watches: s.watches.filter((w) => w.id !== id) }))
    },
  }

  return <ProtoCtx.Provider value={store}>{children}</ProtoCtx.Provider>
}

