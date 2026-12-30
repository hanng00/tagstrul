import { useState } from "react"
import { useSearchParams } from "react-router"
import { Check, CreditCard, Heart, MapPin, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { AmountDisplay, CountDot, EmptyState, Hero, IconButton, Leading, ListCard, ListRow, Loading, Meter, PrimaryButton, Screen, Section, Stack, StickyAction, TrainRow, WeekTrains, formatKr, shortDate } from "@/ds"
import { countWord, daysLeft, URGENT_DAYS, useHomeData } from "./data"
import { PayoutQuestion } from "./PayoutQuestion"
import { needsAnswer, PROVIDER } from "./payout"

function today() {
  return new Date().toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" })
}

/**
 * Hem as a fixed stack: the status line, then Att kräva, Pengar and Dina tåg, in
 * that order every time. Only what's inside a section changes. A due "har du fått
 * pengarna?" is the first thing in Pengar, with a count on its header.
 *
 * `?visa=pengar` (how a push opens the app) scrolls to Pengar and highlights it.
 */
export function HomeScreen() {
  const [params] = useSearchParams()
  const { loading, refreshing, refresh: handleRefresh, routes, claims, toClaim, totalToClaim, totalReceived, activeCard, cardToCheck } = useHomeData()
  const [justPaid, setJustPaid] = useState<number | null>(null)

  if (loading) {
    return <Loading />
  }

  const refresh = (
    <IconButton label="Uppdatera" onClick={handleRefresh} disabled={refreshing}>
      <RefreshCw className={cn("size-[18px]", refreshing && "animate-spin")} />
    </IconButton>
  )

  if (routes.length === 0) {
    return (
      <>
        <Hero eyebrow={today()} title="Vilket tåg tar du?" lead="Lägg till din pendling så letar vi upp förseningar du kan få pengar för." />
        <Screen>
          <Section title="Att kräva">
            <EmptyState
              icon={<MapPin className="size-5" />}
              title="Ingen pendling än"
              action={<PrimaryButton to="/app/routes">Lägg till pendling</PrimaryButton>}
            >
              Vi bevakar tågen du tar och säger till när ett blir sent.
            </EmptyState>
          </Section>
        </Screen>
      </>
    )
  }

  const questions = claims.filter(needsAnswer)
  const waiting = claims.filter((c) => c.status === "submitted" && !needsAnswer(c))
  const waitingKr = waiting.reduce((s, c) => s + c.estimatedCompensation, 0)
  const count = toClaim.length
  const since = claims.map((c) => c.date).sort()[0]
  const cardShare = activeCard && activeCard.price > 0 ? totalReceived / activeCard.price : null

  return (
    <>
      {count > 0 ? (
        <Hero
          eyebrow={today()}
          action={refresh}
          title={count === 1 ? "1 resa att kräva" : `${count} resor att kräva`}
          lead={<>Sammanlagt <AmountDisplay kr={totalToClaim} size="md" tone="primary" /> att hämta.</>}
        />
      ) : (
        <Hero
          eyebrow={today()}
          action={refresh}
          icon={<Check className="size-7" strokeWidth={2.75} />}
          title={since ? "Allt krävt." : "Vi bevakar dina tåg."}
          lead={since ? `Alla sena tåg sedan ${shortDate(since)} är krävda.` : "Blir ett tåg 20 min sent säger vi till, och fyller i kravet åt dig."}
        />
      )}

      <Screen>
        <Section title="Att kräva">
          <Stack>
          {cardToCheck && (
            <ListCard>
              <ListRow
                leading={<Leading><CreditCard className="size-4" /></Leading>}
                title="Vad kostade ditt Movingo-kort?"
                subtitle={`Vi har gissat ${formatKr(cardToCheck.price)}. Fyll i priset, så stämmer summorna.`}
                to={`/app/profile?kort=${encodeURIComponent(cardToCheck.cardId)}`}
              />
            </ListCard>
          )}
          {count > 0 ? (
            <ListCard>
              {toClaim.map((d) => {
                const left = daysLeft(d)
                return (
                  <TrainRow
                    key={d.delayId}
                    train={d}
                    to={`/app/claim/${encodeURIComponent(d.delayId)}`}
                    warning={left !== null && left <= URGENT_DAYS ? `${left === 1 ? "1 dag" : `${left} dagar`} kvar` : undefined}
                  />
                )
              })}
            </ListCard>
          ) : (
            <EmptyState title="Inget att kräva just nu">Vi säger till när nästa tåg blir 20 min sent.</EmptyState>
          )}
          </Stack>
        </Section>

        <Section
          title="Pengar"
          badge={<CountDot count={questions.length} label={`${questions.length} fråga väntar`} />}
          more={{ to: "/app/pengar" }}
          highlight={params.get("visa") === "pengar"}
        >
          <Stack>
            {questions[0] && <PayoutQuestion key={questions[0].claimId} claim={questions[0]} onPaid={setJustPaid} />}
            {justPaid !== null && (
              <ListCard>
                <ListRow
                  leading={<Leading><Heart className="size-4" /></Leading>}
                  title={`Härligt, ${formatKr(justPaid)} kom fram`}
                  subtitle="Pendlar någon du känner samma sträcka? Tipsa dem."
                  to="/app/tipsa"
                />
              </ListCard>
            )}
            {claims.length === 0 ? (
              <EmptyState title="Inga krav än">När du kräver syns pengarna här, från krav till Swish.</EmptyState>
            ) : (
            <ListCard>
              <ListRow
                title="Fått tillbaka"
                subtitle={
                  cardShare === null
                    ? undefined
                    : cardShare >= 1
                      ? `Ditt Movingo-kort på ${formatKr(activeCard!.price)} har betalat sig självt`
                      : `${Math.round(cardShare * 100)} % av ditt Movingo-kort på ${formatKr(activeCard!.price)}`
                }
                trailing={<AmountDisplay kr={totalReceived} size="md" tone="primary" />}
              >
                {cardShare !== null && <Meter value={cardShare} label="Andel av ditt Movingo-kort" />}
              </ListRow>
              {waiting.length > 0 && (
                <ListRow
                  title={`Hos ${PROVIDER}`}
                  subtitle={waiting.length === 1 ? "1 krav väntar på svar" : `${waiting.length} krav väntar på svar`}
                  trailing={<AmountDisplay kr={waitingKr} approx tone="muted" />}
                />
              )}
            </ListCard>
            )}
          </Stack>
        </Section>

        {routes[0] && (
          <Section title="Dina tåg" more={{ to: "/app/tag" }}>
            <WeekTrains route={routes[0]} />
          </Section>
        )}

        {count > 0 && (
          <StickyAction>
            <PrimaryButton to={count === 1 ? `/app/claim/${encodeURIComponent(toClaim[0].delayId)}` : "/app/claim-all"}>
              {count === 1 ? `Kräv ${formatKr(totalToClaim)}` : `Kräv alla ${countWord(count)}, ${formatKr(totalToClaim)}`}
            </PrimaryButton>
          </StickyAction>
        )}
      </Screen>
    </>
  )
}
