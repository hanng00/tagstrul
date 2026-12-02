import { useState } from "react"
import { AlertTriangle, Check, Clock, CreditCard, Loader2, Plus, UserPlus } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { formatKr } from "@/pages/home/format"
import { getMovingoIdError, isValidMovingoId, MOVINGO_CARD_LABELS, type MovingoCard, type MovingoCardType } from "@/types"
import { useNav } from "./nav"
import { cardValidOn, isoDay, profile, useProto, type ProtoDelay, formatDate } from "./data"
import { BackHeader, primaryButton, quietButton, Segmented, StickyAction } from "./parts"

type Step = 0 | 1 | 2 | "sent"
const STEPS = ["Resan", "Kort och Swish", "Skicka"]

/**
 * Claiming in three steps, all pre-filled: check the trip, check which Movingo card and Swish
 * number it goes on, send. The card is picked from the ones on file, the one valid that day
 * already chosen. With no card on file, adding one happens right here.
 */
export function ProtoClaim({ delayIds }: { delayIds?: string[] }) {
  const store = useProto()
  const { back, go } = useNav()
  const [trips] = useState<ProtoDelay[]>(() =>
    store.delays.filter((d) => (delayIds ? delayIds.includes(d.delayId) : d.claimable && !d.claimed && !d.dismissed))
  )
  const tripDate = trips[0]?.date ?? isoDay(0)
  const [step, setStep] = useState<Step>(0)
  const [cardId, setCardId] = useState<string | null>(
    () => store.cards.find((c) => cardValidOn(c, tripDate))?.cardId ?? null
  )
  const [accepted, setAccepted] = useState(true)
  const [sending, setSending] = useState(false)
  const total = trips.reduce((s, d) => s + d.estimatedCompensation, 0)
  const card = store.cards.find((c) => c.cardId === cardId)

  function send() {
    setSending(true)
    setTimeout(() => {
      trips.forEach((t) => store.submitClaim(t.delayId, cardId!))
      setSending(false)
      setStep("sent")
    }, 900)
  }

  if (trips.length === 0) return null
  if (step === "sent") return <Sent trips={trips} total={total} onDone={() => go("/app")} onInvite={() => go("/app/invite")} />

  return (
    <div className="flex flex-1 flex-col">
      <BackHeader title="Kräv ersättning" onBack={() => (step === 0 ? back() : setStep((step - 1) as Step))} />
      <div className="app-padding">
        <div className="flex gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={cn("h-1.5 rounded-full transition-colors", i <= step ? "bg-foreground" : "bg-muted")} />
              <p className={cn("mt-1.5 text-[11px] font-semibold", i === step ? "text-foreground" : "text-muted-foreground")}>{s}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="app-padding flex flex-col pt-5 pb-6">
        {step === 0 && <TripStep trips={trips} total={total} />}
        {step === 1 && <CardStep tripDate={tripDate} cardId={cardId} onPick={setCardId} />}
        {step === 2 && card && (
          <ReviewStep trips={trips} total={total} card={card} accepted={accepted} onAccept={setAccepted} />
        )}
      </div>

      <StickyAction>
        {step === 0 && (
          <button className={primaryButton} onClick={() => setStep(1)}>
            Stämmer, fortsätt
          </button>
        )}
        {step === 1 && (
          <button className={primaryButton} disabled={!card} onClick={() => setStep(2)}>
            {card ? "Fortsätt" : "Välj ett Movingo-kort"}
          </button>
        )}
        {step === 2 && (
          <button className={primaryButton} disabled={!accepted || sending} onClick={send}>
            {sending ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />}
            {sending ? "Skickar…" : `Skicka krav, ${formatKr(total)}`}
          </button>
        )}
      </StickyAction>
    </div>
  )
}

function TripStep({ trips, total }: { trips: ProtoDelay[]; total: number }) {
  if (trips.length > 1) {
    return (
      <>
        <h2 className="text-[26px] leading-tight font-extrabold tracking-tight">{trips.length} resor, {formatKr(total)}</h2>
        <p className="mt-1 text-[15px] text-muted-foreground">Vi har hämtat allt från Trafikverket. Stämmer det?</p>
        <div className="mt-5 space-y-3">
          {trips.map((t) => (
            <TrainCard key={t.delayId} trip={t} compact />
          ))}
        </div>
      </>
    )
  }
  const t = trips[0]
  return (
    <>
      <h2 className="text-[26px] leading-tight font-extrabold tracking-tight">Du har rätt till {formatKr(t.estimatedCompensation)}</h2>
      <p className="mt-1 text-[15px] text-muted-foreground">Vi har hämtat resan från Trafikverket. Stämmer det?</p>
      <div className="mt-5">
        <TrainCard trip={t} />
      </div>
    </>
  )
}

/** One train with planned and real times at both ends, like a departure board. */
export function TrainCard({ trip, compact }: { trip: ProtoDelay; compact?: boolean }) {
  return (
    <div className="animate-fade-up rounded-2xl bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted-foreground">{capitalize(formatDate(trip.date))}</p>
          <p className="text-base font-bold">
            {trip.product} {trip.train}
          </p>
        </div>
        <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-[13px] font-bold text-destructive">
          {trip.cancelled ? "Inställt" : `+${trip.delayMinutes} min`}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-[3.25rem_1rem_1fr] gap-x-2">
        <span className="text-base font-bold tabular-nums">{trip.scheduledDeparture}</span>
        <span className="flex flex-col items-center pt-2">
          <span className="size-2.5 rounded-full bg-foreground" />
          <span className="my-1 w-0.5 flex-1 bg-border" />
        </span>
        <span className="pb-4 text-base font-semibold">{trip.fromStation}</span>

        <span className="flex flex-col">
          {trip.cancelled ? (
            <span className="text-base font-bold text-muted-foreground tabular-nums line-through">{trip.arrivalPlanned}</span>
          ) : (
            <>
              <span className="text-[13px] text-muted-foreground tabular-nums line-through">{trip.arrivalPlanned}</span>
              <span className="text-base font-bold text-destructive tabular-nums">{trip.arrivalActual}</span>
              {"live" in trip && trip.live && <span className="text-[11px] text-muted-foreground">beräknad</span>}
            </>
          )}
        </span>
        <span className="flex justify-center pt-2">
          <span className="size-2.5 rounded-full border-2 border-foreground" />
        </span>
        <span className="pt-1 text-base font-semibold">{trip.toStation}</span>
      </div>

      {!compact && trip.reason && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-[13px]">
          <AlertTriangle className="size-4 shrink-0 text-destructive" />
          {trip.reason}
        </p>
      )}
      <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
        <span className="text-[13px] text-muted-foreground">
          {trip.cancelled ? "Inställt tåg ger hela resans pris" : trip.delayMinutes >= 40 ? "40+ min ger 75 %" : "20+ min ger 50 %"}
        </span>
        <span className="text-xl font-extrabold tabular-nums">{formatKr(trip.estimatedCompensation)}</span>
      </div>
    </div>
  )
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function CardStep({ tripDate, cardId, onPick }: { tripDate: string; cardId: string | null; onPick: (id: string) => void }) {
  const { cards, addCard } = useProto()
  const [adding, setAdding] = useState(cards.length === 0)

  return (
    <>
      <h2 className="text-[26px] leading-tight font-extrabold tracking-tight">Vilket kort åkte du på?</h2>
      <p className="mt-1 text-[15px] text-muted-foreground">
        Tågbolaget betalar tillbaka på Movingo-kortet som gällde {formatDate(tripDate)}.
      </p>

      {cards.length > 0 && (
        <div className="mt-5 divide-y divide-border overflow-hidden rounded-2xl bg-card" role="radiogroup">
          {cards.map((c) => {
            const valid = cardValidOn(c, tripDate)
            const selected = c.cardId === cardId
            return (
              <button
                key={c.cardId}
                role="radio"
                aria-checked={selected}
                disabled={!valid}
                onClick={() => onPick(c.cardId)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50 disabled:hover:bg-transparent"
              >
                <span className={cn("flex h-9 w-12 shrink-0 items-center justify-center rounded-md", valid ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                  <CreditCard className="size-4" />
                </span>
                <span className={cn("min-w-0 flex-1", !valid && "opacity-50")}>
                  <span className="block text-[15px] font-semibold">{MOVINGO_CARD_LABELS[c.cardType]}</span>
                  <span className="block font-mono text-[13px] tracking-wider text-muted-foreground">{c.movingoId}</span>
                  <span className="block text-[13px] text-muted-foreground">
                    {valid ? `Gällde ${formatDate(tripDate)}` : `Gick ut ${formatDate(c.expiryDate)}, gällde inte den dagen`}
                  </span>
                </span>
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                    selected ? "border-primary bg-primary text-primary-foreground" : "border-input"
                  )}
                >
                  {selected && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </button>
            )
          })}
          {!adding && (
            <button
              onClick={() => setAdding(true)}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] font-semibold text-primary hover:bg-muted/50"
            >
              <span className="flex h-9 w-12 items-center justify-center rounded-md border border-dashed border-primary/40">
                <Plus className="size-4" />
              </span>
              Lägg till ett annat kort
            </button>
          )}
        </div>
      )}

      {adding && (
        <AddCard
          first={cards.length === 0}
          onCancel={cards.length > 0 ? () => setAdding(false) : undefined}
          onAdd={(c) => {
            const card = addCard(c)
            onPick(card.cardId)
            setAdding(false)
          }}
        />
      )}

      <p className="mt-6 mb-2 px-1 text-[13px] font-semibold text-muted-foreground">Pengarna skickas till</p>
      <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
        <SummaryRow label="Swish" value={profile.swishPhone} action="Ändra" />
        <SummaryRow label="Namn" value={`${profile.firstName} ${profile.lastName}`} />
        <SummaryRow label="E-post" value={profile.email} />
      </div>
      <p className="mt-2 px-1 text-[13px] text-muted-foreground">Från din profil. Ändrar du här ändras det där också.</p>
    </>
  )
}

const CARD_TYPES: { value: MovingoCardType; label: string; days: number; price: number }[] = [
  { value: "movingo-30", label: "30 dagar", days: 30, price: 2650 },
  { value: "movingo-90", label: "90 dagar", days: 90, price: 7520 },
  { value: "movingo-year", label: "År", days: 365, price: 27400 },
]

export function AddCard({ first, onAdd, onCancel }: { first: boolean; onAdd: (c: Omit<MovingoCard, "cardId">) => void; onCancel?: () => void }) {
  const [movingoId, setMovingoId] = useState("")
  const [type, setType] = useState<MovingoCardType>("movingo-30")
  const [touched, setTouched] = useState(false)
  const [bought, setBought] = useState(isoDay(-10))
  const t = CARD_TYPES.find((x) => x.value === type)!
  const error = touched && movingoId ? getMovingoIdError(movingoId) : null

  return (
    <div className="animate-fade-up mt-5 rounded-2xl bg-card p-4">
      {first && (
        <div className="mb-4 flex items-start gap-3 rounded-xl bg-primary-soft px-3 py-2.5 text-[13px] leading-snug">
          <CreditCard className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>Du har inget Movingo-kort sparat än. Lägg in det en gång, så väljer vi det automatiskt nästa gång.</span>
        </div>
      )}
      <p className="text-[15px] font-bold">Nytt Movingo-kort</p>

      <label className="mt-3 flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Movingo-nummer, står på kortet eller i appen</span>
        <Input
          value={movingoId}
          onChange={(e) => setMovingoId(e.target.value.toUpperCase())}
          onBlur={() => setTouched(true)}
          placeholder="BWTF8E962"
          className="input-mobile font-mono tracking-wider"
          aria-invalid={!!error}
        />
        {error && <span className="text-[13px] text-destructive">{error}</span>}
      </label>

      <p className="mt-4 mb-1.5 text-xs font-medium text-muted-foreground">Typ</p>
      <Segmented value={type} onChange={setType} options={CARD_TYPES.map((c) => ({ value: c.value, label: c.label }))} />

      <label className="mt-4 flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Första giltiga dag</span>
        <Input type="date" value={bought} onChange={(e) => setBought(e.target.value)} className="input-mobile" />
      </label>

      <button
        className={cn(primaryButton, "mt-5 h-12 text-[15px]")}
        disabled={!isValidMovingoId(movingoId)}
        onClick={() => {
          const exp = new Date(bought)
          exp.setDate(exp.getDate() + t.days)
          onAdd({ movingoId, cardType: type, price: t.price, purchaseDate: bought, expiryDate: exp.toISOString().slice(0, 10) })
        }}
      >
        Spara kortet
      </button>
      {onCancel && (
        <button className={quietButton} onClick={onCancel}>
          Avbryt
        </button>
      )}
    </div>
  )
}

function SummaryRow({ label, value, action, strong }: { label: string; value: string; action?: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 text-[15px]">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("flex items-center gap-3 text-right", strong ? "font-bold" : "font-medium")}>
        {value}
        {action && <span className="text-[13px] font-semibold text-primary">{action}</span>}
      </span>
    </div>
  )
}

function ReviewStep({
  trips,
  total,
  card,
  accepted,
  onAccept,
}: {
  trips: ProtoDelay[]
  total: number
  card: MovingoCard
  accepted: boolean
  onAccept: (v: boolean) => void
}) {
  return (
    <>
      <h2 className="text-[26px] leading-tight font-extrabold tracking-tight">Skicka till Mälardalstrafik</h2>
      <p className="mt-1 text-[15px] text-muted-foreground">Kolla en sista gång. Vi skickar i ditt namn.</p>

      <div className="mt-5 divide-y divide-border overflow-hidden rounded-2xl bg-card">
        {trips.map((t) => (
          <SummaryRow
            key={t.delayId}
            label={`${t.scheduledDeparture} ${formatDate(t.date)}`}
            value={`${t.cancelled ? "Inställt" : `${t.delayMinutes} min`}, ${formatKr(t.estimatedCompensation)}`}
          />
        ))}
        <SummaryRow label="Movingo" value={`${MOVINGO_CARD_LABELS[card.cardType]}, ${card.movingoId}`} />
        <SummaryRow label="Swish" value={profile.swishPhone} />
        <div className="flex items-baseline justify-between px-4 py-4">
          <span className="text-[15px] text-muted-foreground">Du får tillbaka</span>
          <span className="text-2xl font-extrabold tabular-nums">~{formatKr(total)}</span>
        </div>
      </div>

      <label className="mt-4 flex items-start gap-3 px-1 text-[13px] text-muted-foreground">
        <input type="checkbox" checked={accepted} onChange={(e) => onAccept(e.target.checked)} className="mt-0.5 size-5 rounded border-border accent-[var(--primary)]" />
        <span>
          Uppgifterna stämmer och kravet får skickas till Mälardalstrafik enligt deras{" "}
          <span className="underline">villkor</span>.
        </span>
      </label>
    </>
  )
}

function Sent({ trips, total, onDone, onInvite }: { trips: ProtoDelay[]; total: number; onDone: () => void; onInvite: () => void }) {
  const paidBy = new Date()
  paidBy.setDate(paidBy.getDate() + 14)
  const steps = [
    { done: true, title: "Skickat idag", text: `${trips.length === 1 ? "Kravet" : `${trips.length} krav`} ligger hos Mälardalstrafik.` },
    { done: false, title: "Mälardalstrafik handlägger", text: "Brukar ta en till två veckor." },
    { done: false, title: `Pengar på Swish runt ${formatDate(paidBy.toISOString())}`, text: "Vi frågar dig då om de kom, så du slipper hålla koll." },
  ]
  return (
    <div className="flex flex-1 flex-col">
      <div className="app-padding flex flex-col pt-14 pb-6">
        <span className="animate-scale-in flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Check className="size-8" strokeWidth={2.75} />
        </span>
        <h1 className="mt-5 text-[40px] leading-[1.05] font-extrabold tracking-tight">Skickat.</h1>
        <p className="mt-2 text-[17px] text-muted-foreground">
          ~{formatKr(total)} är på väg till din Swish.
        </p>

        <ol className="mt-8 rounded-2xl bg-card p-4">
          {steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[1.5rem_1fr] gap-x-3">
              <span className="flex flex-col items-center">
                <span className={cn("flex size-6 items-center justify-center rounded-full", s.done ? "bg-primary text-primary-foreground" : "border-2 border-input bg-card text-muted-foreground")}>
                  {s.done ? <Check className="size-3.5" strokeWidth={3} /> : <Clock className="size-3" />}
                </span>
                {i < steps.length - 1 && <span className="my-1 w-0.5 flex-1 bg-border" />}
              </span>
              <span className={cn(i < steps.length - 1 && "pb-4")}>
                <span className="block text-[15px] font-semibold">{s.title}</span>
                <span className="block text-[13px] text-muted-foreground">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>

        <button
          onClick={onInvite}
          className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-input px-4 py-4 text-left transition-colors hover:bg-card"
        >
          <UserPlus className="size-5 shrink-0 text-primary" />
          <span className="text-[15px]">
            <span className="font-semibold">Fler på {trips[0].product} {trips[0].train}?</span>{" "}
            <span className="text-muted-foreground">Skicka dem en länk, de kan kräva samma tåg.</span>
          </span>
        </button>
      </div>
      <StickyAction>
        <button className={primaryButton} onClick={onDone}>
          Klart
        </button>
      </StickyAction>
    </div>
  )
}
