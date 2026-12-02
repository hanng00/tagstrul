import { CircleCheck, CircleX } from "lucide-react"
import { useClaims } from "@/lib/queries"
import {
  AmountDisplay,
  BackHeader,
  CountDot,
  EmptyState,
  Leading,
  ListCard,
  ListRow,
  Loading,
  Meter,
  Note,
  Screen,
  Section,
  Stack,
  StatusBadge,
  TrainRow,
  shortDate,
} from "@/ds"
import { receivedKr } from "./data"
import { PayoutQuestion } from "./PayoutQuestion"
import {
  expectedBy,
  needsAnswer,
  PROVIDER,
  snoozedUntil,
  today,
  waitProgress,
} from "./payout"

/**
 * Pengar, opened from "Visa mer" on Hem's Pengar section: every question, what's
 * with the train company, and what's done.
 */
export function PengarScreen() {
  const { data: claims = [], isLoading } = useClaims()
  if (isLoading) {
    return <Loading />
  }
  const totalReceived = receivedKr(claims)
  const questions = claims.filter(needsAnswer)
  const waiting = claims.filter(
    (c) => c.status === "submitted" && !needsAnswer(c)
  )
  const done = claims
    .filter((c) => c.status !== "submitted")
    .sort((a, b) => (b.resolvedAt ?? "").localeCompare(a.resolvedAt ?? ""))

  return (
    <>
      <BackHeader
        parent="Hem"
        to="/app"
        title="Pengar"
        lead={
          <>
            Du har fått tillbaka{" "}
            <AmountDisplay kr={totalReceived} tone="primary" />.
          </>
        }
      />
      <Screen>
        {questions.length > 0 && (
          <Section
            title="Behöver ditt svar"
            badge={<CountDot count={questions.length} />}
          >
            <Stack>
              {questions.map((c) => (
                <PayoutQuestion key={c.claimId} claim={c} />
              ))}
            </Stack>
          </Section>
        )}

        <Section title={`Hos ${PROVIDER}`}>
          {waiting.length > 0 ? (
            <>
              <ListCard>
                {waiting.map((c) => {
                  const snooze = snoozedUntil(c.claimId)
                  return (
                    <TrainRow
                      key={c.claimId}
                      train={c}
                      subtitle={
                        snooze && snooze > today()
                          ? `Inte än. Vi frågar igen ${shortDate(snooze)}.`
                          : `Skickat ${shortDate(c.submittedAt)}, väntas runt ${shortDate(expectedBy(c))}`
                      }
                    >
                      <Meter value={waitProgress(c)} label="Väntetid" />
                    </TrainRow>
                  )
                })}
              </ListCard>
              <Note>
                {PROVIDER} brukar betala inom två till fyra veckor. Vi frågar
                dig när pengarna borde ha kommit.
              </Note>
            </>
          ) : (
            <EmptyState title="Inget hos tågbolaget">
              Krav du skickar hamnar här tills pengarna kommer.
            </EmptyState>
          )}
        </Section>

        {done.length > 0 && (
          <Section title="Klart">
            <ListCard>
              {done.map((c) => (
                <ListRow
                  key={c.claimId}
                  leading={
                    <Leading tone={c.status === "approved" ? "soft" : "muted"}>
                      {c.status === "approved" ? (
                        <CircleCheck className="size-4" />
                      ) : (
                        <CircleX className="size-4" />
                      )}
                    </Leading>
                  }
                  title={`${c.scheduledDeparture} ${c.fromStation} → ${c.toStation}`}
                  subtitle={`${shortDate(c.date)}. ${c.status === "approved" ? "Pengarna kom" : `${PROVIDER} sa nej`}${c.resolvedAt ? ` ${shortDate(c.resolvedAt)}` : ""}.`}
                  trailing={
                    c.status === "approved" ? (
                      <AmountDisplay
                        kr={c.actualCompensation ?? c.estimatedCompensation}
                        tone="primary"
                      />
                    ) : (
                      <StatusBadge>Nej</StatusBadge>
                    )
                  }
                />
              ))}
            </ListCard>
          </Section>
        )}
      </Screen>
    </>
  )
}
