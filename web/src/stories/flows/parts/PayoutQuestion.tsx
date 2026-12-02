import { useState } from "react"
import { X } from "lucide-react"
import { toast } from "sonner"
import { formatKr } from "@/pages/home/format"
import { ChoiceButton, PrimaryButton, QuestionCard, Stack, TextInput } from "../../ds"
import type { ProtoClaim } from "../../mocks/db"
import { useAnswerClaim } from "../data"
import { addDays, expectedBy, PROVIDER, shortDate, today } from "../payout/payout"

/**
 * "Har du fått 170 kr?" for one claim whose money is due. Ja is the big button; Annat belopp
 * and Nej open a follow-up in the same card. `onPaid` lets the screen say thanks.
 */
export function PayoutQuestion({ claim, onPaid }: { claim: ProtoClaim; onPaid?: (kr: number) => void }) {
  const answer = useAnswerClaim()
  const kr = claim.estimatedCompensation
  const paid = async (n: number) => {
    await answer.mutateAsync({ claimId: claim.claimId, answer: "paid", kr: n })
    onPaid?.(n)
  }

  return (
    <QuestionCard
      eyebrow={`Skickat ${shortDate(claim.submittedAt)} till ${PROVIDER}`}
      question={`Har du fått ${formatKr(kr)}?`}
      context={`${claim.scheduledDeparture} ${claim.fromStation} → ${claim.toStation}, ${shortDate(claim.date)}. Borde ha kommit runt ${shortDate(expectedBy(claim))}. Kolla din Swish.`}
      primary={{ label: `Ja, ${formatKr(kr)}`, onSelect: () => paid(kr) }}
      secondary={[
        { label: "Annat belopp", then: () => <OtherAmount initial={kr} busy={answer.isPending} onSave={paid} /> },
        {
          label: "Nej",
          then: () => (
            <Stack>
              <ChoiceButton
                title="Inte än"
                detail="Fråga igen om en vecka"
                disabled={answer.isPending}
                onClick={() =>
                  answer.mutate(
                    { claimId: claim.claimId, answer: "notYet" },
                    { onSuccess: () => toast(`Vi frågar igen ${shortDate(addDays(today(), 7))}`) }
                  )
                }
              />
              <ChoiceButton
                title="De sa nej"
                detail="Kravet flyttas till Klart"
                icon={<X className="size-4 text-destructive" />}
                disabled={answer.isPending}
                onClick={() => answer.mutate({ claimId: claim.claimId, answer: "rejected" }, { onSuccess: () => toast("Sparat som nej") })}
              />
            </Stack>
          ),
        },
      ]}
    />
  )
}

function OtherAmount({ initial, busy, onSave }: { initial: number; busy: boolean; onSave: (kr: number) => void }) {
  const [value, setValue] = useState(String(initial))
  const n = Number(value)
  return (
    <Stack>
      <TextInput aria-label="Hur mycket fick du?" type="number" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
      <PrimaryButton disabled={!(n > 0)} loading={busy} onClick={() => onSave(n)}>
        Spara {n > 0 ? formatKr(n) : ""}
      </PrimaryButton>
    </Stack>
  )
}
