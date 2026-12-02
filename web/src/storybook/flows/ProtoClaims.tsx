import { useState } from "react"
import { Check, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { formatKr } from "@/pages/home/format"
import { useNav } from "./nav"
import { isoDay, needsAnswer, useProto, type ProtoClaim, formatDate } from "./data"
import { BackHeader, SectionTitle } from "./parts"

/**
 * Mina krav: one place for every claim after it's sent. What needs an answer comes first,
 * as one question with the likely answer as the big button. Then what the train company is
 * still handling, with when to expect money, then the history.
 */
export function ProtoClaims() {
  const { claims, received } = useProto()
  const { back } = useNav()
  const [answered, setAnswered] = useState<string[]>([])
  const ask = claims.filter((c) => needsAnswer(c) || answered.includes(c.claimId))
  const waiting = claims.filter((c) => c.status === "submitted" && !needsAnswer(c) && !answered.includes(c.claimId))
  const done = claims.filter((c) => c.status !== "submitted" && !answered.includes(c.claimId))

  return (
    <div className="flex flex-1 flex-col">
      <BackHeader title="Mina krav" onBack={back} />
      <div className="app-padding pb-10">
        <div className="flex items-baseline justify-between rounded-2xl bg-card px-5 py-4">
          <span className="text-[15px] text-muted-foreground">Fått tillbaka hittills</span>
          <span key={received} className="animate-scale-in text-2xl font-extrabold tabular-nums">{formatKr(received)}</span>
        </div>

        {ask.length > 0 && (
          <section className="mt-8">
            <SectionTitle>Behöver ditt svar</SectionTitle>
            <div className="space-y-3">
              {ask.map((c) => (
                <AnswerCard key={c.claimId} claim={c} onAnswered={() => setAnswered((a) => [...a, c.claimId])} />
              ))}
            </div>
          </section>
        )}

        {waiting.length > 0 && (
          <section className="mt-8">
            <SectionTitle>Hos tågbolaget</SectionTitle>
            <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
              {waiting.map((c) => (
                <WaitingRow key={c.claimId} claim={c} />
              ))}
            </div>
          </section>
        )}

        {done.length > 0 && (
          <section className="mt-8">
            <SectionTitle>Klart</SectionTitle>
            <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
              {done.map((c) => (
                <DoneRow key={c.claimId} claim={c} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

function tripLine(c: ProtoClaim) {
  return `${c.scheduledDeparture} mot ${c.toStation}, ${formatDate(c.date)}`
}

function AnswerCard({ claim, onAnswered }: { claim: ProtoClaim; onAnswered: () => void }) {
  const { answerClaim } = useProto()
  const [mode, setMode] = useState<"ask" | "amount" | "no">("ask")
  const [amount, setAmount] = useState(String(claim.estimatedCompensation))

  function answer(a: Parameters<typeof answerClaim>[1]) {
    answerClaim(claim.claimId, a)
    onAnswered()
  }

  if (claim.status !== "submitted" || claim.snoozedUntil) {
    const paid = claim.status === "approved"
    return (
      <div className="animate-fade-in flex items-center gap-3 rounded-2xl bg-card p-4">
        <span className={cn("flex size-10 items-center justify-center rounded-full", paid ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>
          {paid ? <Check className="size-5" strokeWidth={2.75} /> : claim.snoozedUntil ? "7" : <X className="size-5" />}
        </span>
        <span className="text-[15px]">
          {paid ? (
            <>
              <span className="font-semibold">+{formatKr(claim.actualCompensation ?? 0)} tillagt.</span>{" "}
              <span className="text-muted-foreground">Bra, nu stämmer räkningen.</span>
            </>
          ) : claim.snoozedUntil ? (
            <span className="text-muted-foreground">Vi frågar igen om en vecka.</span>
          ) : (
            <span className="text-muted-foreground">Noterat. Vi räknar inte med de pengarna.</span>
          )}
        </span>
      </div>
    )
  }

  return (
    <div className="animate-fade-up rounded-2xl bg-card p-4">
      <p className="text-[13px] text-muted-foreground">{tripLine(claim)}</p>
      <p className="mt-1 text-[22px] leading-tight font-extrabold tracking-tight">
        Har du fått {formatKr(claim.estimatedCompensation)} på Swish?
      </p>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {claim.provider} brukar betala inom två veckor. Det har gått {daysSince(claim.submittedAt)} dagar.
      </p>

      {mode === "ask" && (
        <div className="mt-4 space-y-2">
          <button
            onClick={() => answer({ paid: claim.estimatedCompensation })}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Check className="size-4" strokeWidth={3} /> Ja, {formatKr(claim.estimatedCompensation)}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setMode("amount")} className="h-12 rounded-xl border border-border text-[15px] font-semibold hover:bg-muted">
              Annat belopp
            </button>
            <button onClick={() => setMode("no")} className="h-12 rounded-xl border border-border text-[15px] font-semibold hover:bg-muted">
              Nej
            </button>
          </div>
        </div>
      )}

      {mode === "amount" && (
        <div className="mt-4">
          <label className="text-xs font-medium text-muted-foreground">Hur mycket kom?</label>
          <div className="mt-1 flex items-center gap-2">
            <Input type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className="input-mobile" autoFocus />
            <span className="text-[15px] text-muted-foreground">kr</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => setMode("ask")} className="h-12 rounded-xl border border-border text-[15px] font-semibold hover:bg-muted">
              Tillbaka
            </button>
            <button
              onClick={() => answer({ paid: Number(amount) || 0 })}
              className="h-12 rounded-xl bg-primary text-[15px] font-bold text-primary-foreground hover:bg-primary/90"
            >
              Spara
            </button>
          </div>
        </div>
      )}

      {mode === "no" && (
        <div className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border">
          <button onClick={() => answer("snooze")} className="block w-full px-4 py-3 text-left hover:bg-muted/50">
            <span className="block text-[15px] font-semibold">Inte än</span>
            <span className="block text-[13px] text-muted-foreground">Fråga mig igen om en vecka</span>
          </button>
          <button onClick={() => answer("rejected")} className="block w-full px-4 py-3 text-left hover:bg-muted/50">
            <span className="block text-[15px] font-semibold">De sa nej</span>
            <span className="block text-[13px] text-muted-foreground">Vi slutar fråga och räknar inte med pengarna</span>
          </button>
          <button onClick={() => setMode("ask")} className="block w-full px-4 py-3 text-left text-[15px] text-muted-foreground hover:bg-muted/50">
            Tillbaka
          </button>
        </div>
      )}
    </div>
  )
}

function daysSince(iso: string) {
  return Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000)
}

function WaitingRow({ claim }: { claim: ProtoClaim }) {
  const total = daysSince(claim.submittedAt) + Math.max(0, -daysSince(claim.expectedBy))
  const share = Math.min(1, daysSince(claim.submittedAt) / Math.max(total, 1))
  const today = isoDay(0)
  return (
    <div className="px-4 py-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate text-[15px] font-semibold">{tripLine(claim)}</span>
        <span className="text-[15px] font-bold tabular-nums text-muted-foreground">~{formatKr(claim.estimatedCompensation)}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary/60" style={{ width: `${Math.max(8, share * 100)}%` }} />
      </div>
      <p className="mt-1.5 text-[13px] text-muted-foreground">
        {claim.submittedAt === today ? "Skickat idag" : `Skickat ${formatDate(claim.submittedAt)}`}, pengar väntas runt{" "}
        {formatDate(claim.expectedBy)}
      </p>
    </div>
  )
}

function DoneRow({ claim }: { claim: ProtoClaim }) {
  const paid = claim.status === "approved"
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className={cn("flex size-7 items-center justify-center rounded-full", paid ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>
        {paid ? <Check className="size-4" strokeWidth={3} /> : <X className="size-4" />}
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px]">{tripLine(claim)}</span>
      <span className={cn("text-[15px] font-bold tabular-nums", !paid && "text-muted-foreground line-through")}>
        {formatKr(claim.actualCompensation ?? claim.estimatedCompensation)}
      </span>
    </div>
  )
}
