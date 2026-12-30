import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { Check, Users } from "lucide-react"
import { formatPhone, getPhoneDigits } from "@/components/ui-extended/phone-utils"
import { claimProviderFor } from "@/lib/claim-provider"
import { useAddMovingoCard, useDelays, useMovingoCards, useProfile } from "@/lib/queries"
import { useConfirmClaim, useStartClaim, useSubmitBank, useSubmitContact } from "@/features/claims"
import { formatKr } from "@/ds"
import { formatPersonnummer, validatePersonnummer } from "@/lib/personnummer"
import { MOVINGO_CARD_LABELS, type Delay, type MovingoCard } from "@/types"
import { toClaimOf } from "./data"
import { BackHeader, Hero, InlineEditRow, Leading, ListCard, ListRow, Loading, MovingoCardPicker, Note, PickerRow, PrimaryButton, Screen, Section, Sheet, StickyAction, TrainRow, cardFromNumber, isCardNumber, parseCardPrice, validOn } from "@/ds"

type Editable = "name" | "email" | "swish" | "pnr"

/**
 * Kräv ersättning on one screen. Everything is filled in from what we know: the
 * trips, the Movingo card that covered the day, Swish, name and e-mail. Each fact has
 * "Ändra" for the odd case; the card's opens the card picker. A returning user taps Kräv on
 * Hem, then Skicka. On first use the card's number and price are typed.
 *
 * /app/claim/:delayId for one trip, /app/claim-all for every trip on Hem.
 */
export function ClaimScreen({ all = false }: { all?: boolean }) {
  const { delayId } = useParams<{ delayId: string }>()
  const navigate = useNavigate()
  const { data: delays = [], isLoading } = useDelays()
  const { data: cards = [] } = useMovingoCards()
  const { data: profile } = useProfile()

  const addCard = useAddMovingoCard()
  const startClaim = useStartClaim()
  const submitContact = useSubmitContact()
  const submitBank = useSubmitBank()
  const confirmClaim = useConfirmClaim()

  // Held still while sending, since each claim sent drops out of the live list.
  const [frozen, setFrozen] = useState<Delay[] | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [cardNumber, setCardNumber] = useState("")
  const [cardPrice, setCardPrice] = useState("")
  const [edits, setEdits] = useState<Partial<Record<Editable, string>>>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState<Delay[] | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  if (isLoading || !profile) {
    return <Loading />
  }
  if (sent) return <Sent trips={sent} onDone={() => navigate("/app")} />

  const trips = frozen ?? (all ? toClaimOf(delays) : delays.filter((d) => d.delayId === delayId && !d.claimed))
  if (trips.length === 0) {
    return <BackHeader parent="Hem" to="/app" title="Inget att kräva" lead="Resan är redan krävd eller borttagen." />
  }

  const provider = claimProviderFor(trips[0].operator)
  const total = trips.reduce((s, d) => s + d.estimatedCompensation, 0)
  const firstDate = trips.map((t) => t.date).sort()[0]
  const cardFor = (d: Delay) => {
    const fits = cards.filter((c) => validOn(c, d.date))
    return fits.find((c) => c.cardId === picked) ?? (fits.length === 1 ? fits[0] : undefined)
  }
  const tripCards = trips.map(cardFor)
  const shownCards = [...new Map(tripCards.filter((c): c is MovingoCard => Boolean(c)).map((c) => [c.cardId, c])).values()]
  const noCardSaved = cards.length === 0
  const missingCard = tripCards.some((c) => !c)
  const typedOk = isCardNumber(cardNumber) && Boolean(parseCardPrice(cardPrice))
  const canSend = !sending && (!missingCard || (noCardSaved && typedOk))

  const values: Record<Editable, string> = {
    name: edits.name ?? `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim(),
    email: edits.email ?? profile.email ?? "",
    swish: edits.swish ?? formatPhone(profile.swishPhone ?? profile.phone ?? ""),
    pnr: edits.pnr ?? (profile.personalNumber ?? "").replace(/\D/g, ""),
  }
  const pnrOk = validatePersonnummer(values.pnr).valid
  const savedPnrOk = validatePersonnummer(profile.personalNumber ?? "").valid
  async function send() {
    setSending(true)
    setFrozen(trips)
    setFailed(null)
    try {
      if (missingCard && noCardSaved) await addCard.mutateAsync(cardFromNumber(cardNumber, cardPrice, firstDate))
      const [firstName, ...rest] = values.name.split(" ")
      for (const d of trips) {
        const s = await startClaim.mutateAsync(d.delayId)
        const c = await submitContact.mutateAsync({
          claimToken: s.claimToken,
          firstName,
          lastName: rest.join(" "),
          email: values.email,
          phone: getPhoneDigits(formatPhone(profile!.phone ?? values.swish)),
        })
        const b = await submitBank.mutateAsync({ claimToken: c.claimToken, personalNumber: formatPersonnummer(values.pnr), swishPhone: getPhoneDigits(values.swish) })
        await confirmClaim.mutateAsync({ claimToken: b.claimToken, barId: b.barId, delayId: d.delayId })
      }
      setSent(trips)
    } catch (e) {
      setFailed(e instanceof Error ? e.message : "Något gick fel")
      setSending(false)
      setFrozen(null)
    }
  }

  return (
    <>
      <BackHeader
        parent="Hem"
        to="/app"
        title={`Du har rätt till ${formatKr(total)}`}
        lead={`Vi skickar kravet till ${provider.name}. Pengarna kommer på Swish, oftast inom 2–4 veckor.`}
      />
      <Screen>
        <Section title={trips.length === 1 ? "Resan" : `${trips.length} resor`}>
          <ListCard>
            {trips.map((d) => (
              <TrainRow key={d.delayId} train={d} />
            ))}
          </ListCard>
        </Section>

        <Section title="Dina uppgifter">
          <ListCard>
            {noCardSaved ? (
              <>
                <InlineEditRow live mono label="Movingo-kort" value={cardNumber} onSave={setCardNumber} placeholder="Kortnummer" />
                <InlineEditRow live label="Pris, hela kortet" kind="number" value={cardPrice} onSave={setCardPrice} placeholder="T.ex. 2560 kr" />
              </>
            ) : (
              <PickerRow
                label="Movingo-kort"
                onPick={() => setPickerOpen(true)}
                value={missingCard ? undefined : shownCards.map((c) => `${MOVINGO_CARD_LABELS[c.cardType]}, ${c.movingoId}`).join(" · ")}
                placeholder="Välj kortet du reste på"
              />
            )}
            <InlineEditRow label="Swish" kind="tel" value={getPhoneDigits(values.swish)} onSave={(v) => setEdits((x) => ({ ...x, swish: v }))} />
            <InlineEditRow label="Namn" value={values.name} onSave={(v) => setEdits((x) => ({ ...x, name: v }))} validate={(v) => (v.includes(" ") ? null : "För- och efternamn")} />
            <InlineEditRow label="E-post" kind="email" value={values.email} onSave={(v) => setEdits((x) => ({ ...x, email: v }))} />
            <InlineEditRow
              label="Personnummer"
              live={!savedPnrOk}
              value={values.pnr}
              display={pnrOk ? `${values.pnr.slice(0, values.pnr.length - 4)}-••••` : undefined}
              placeholder="ÅÅÅÅMMDDNNNN"
              validate={(v) => validatePersonnummer(v).error ?? null}
              onSave={(v) => setEdits((x) => ({ ...x, pnr: v.replace(/\D/g, "") }))}
            />
          </ListCard>
          {noCardSaved && <Note>Kortnumret står på kortet och i Mälardalstrafiks app, och priset avgör hur mycket du får. Vi sparar det till nästa gång.</Note>}
          {!savedPnrOk && <Note>Tågbolaget behöver ditt personnummer för att betala ut. Vi sparar det till nästa gång.</Note>}
          {failed ? (
            <Note>Kunde inte skicka: {failed}. Försök igen.</Note>
          ) : (
            <Note>
              När du skickar godkänner du våra villkor och att vi ansöker hos {provider.name} åt dig enligt deras villkor.
            </Note>
          )}
        </Section>

        <StickyAction>
          <PrimaryButton disabled={!canSend || !pnrOk} loading={sending} onClick={send}>
            {sending ? "Skickar…" : `Skicka, ${formatKr(total)}`}
          </PrimaryButton>
        </StickyAction>
      </Screen>

      {pickerOpen && (
        <Sheet title="Välj Movingo-kort" onClose={() => setPickerOpen(false)}>
          <MovingoCardPicker
            cards={cards}
            tripDate={firstDate}
            selected={tripCards[0]?.cardId ?? null}
            onSelect={(id) => {
              setPicked(id)
              setPickerOpen(false)
            }}
            adding={addCard.isPending}
            onAdd={(c) =>
              addCard.mutate(c, {
                onSuccess: (saved) => {
                  if (validOn(saved, firstDate)) setPicked(saved.cardId)
                  setPickerOpen(false)
                },
              })
            }
          />
        </Sheet>
      )}
    </>
  )
}

/** After Skicka: what happens now, and the moment to tip someone on the same train. */
function Sent({ trips, onDone }: { trips: Delay[]; onDone: () => void }) {
  const total = trips.reduce((s, d) => s + d.estimatedCompensation, 0)
  const provider = claimProviderFor(trips[0].operator)
  const first = trips[0]
  return (
    <>
      <Hero
        icon={<Check className="size-7" strokeWidth={2.75} />}
        title="Skickat."
        lead={`${trips.length === 1 ? "Kravet" : `${trips.length} krav`} på ~${formatKr(total)} ligger hos ${provider.name}. Vi frågar dig om ungefär en vecka om pengarna har kommit.`}
      />
      <Screen>
        <Section title="Satt någon mer på tåget?">
          <ListCard>
            <ListRow
              leading={<Leading><Users className="size-4" /></Leading>}
              title="Tipsa en kollega"
              subtitle={`De kan också få ~${formatKr(first.estimatedCompensation)} för ${first.scheduledDeparture}.`}
              to="/app/tipsa"
            />
          </ListCard>
        </Section>
        <StickyAction>
          <PrimaryButton onClick={onDone}>Till Hem</PrimaryButton>
        </StickyAction>
      </Screen>
    </>
  )
}
