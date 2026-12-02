import { useState } from "react"
import { Check, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { MOVINGO_CARD_LABELS, type MovingoCard } from "@/types"
import { AddCardForm } from "./AddCardForm"
import { QuietButton } from "./buttons"
import { validOn } from "./cards"

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }).replace(/\.$/, "")
}

/**
 * Which Movingo card the trip was made on. Lists the cards saved on the profile, with the
 * one that was valid that day already chosen. Cards that didn't cover the day can't be
 * picked. With no card, or none that fits, the user adds one here; it is saved to the
 * profile too. Shown in a Sheet titled "Välj Movingo-kort".
 */
export function MovingoCardPicker({
  cards,
  tripDate,
  selected,
  onSelect,
  onAdd,
  adding,
}: {
  cards: MovingoCard[]
  tripDate: string
  selected: string | null
  onSelect: (cardId: string) => void
  onAdd: (card: Omit<MovingoCard, "cardId">) => void
  adding: boolean
}) {
  const fitting = cards.filter((c) => validOn(c, tripDate)).length
  const anyValid = fitting > 0
  const [formOpen, setFormOpen] = useState(!anyValid)
  const day = new Date(tripDate).toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" })

  return (
    <section aria-label="Movingo-kortet du reste på">
      <p className="text-[15px] leading-snug text-muted-foreground">
        {cards.length === 0
          ? "Du har inget kort sparat. Lägg in kortet du reste på, så sparas det på din profil också."
          : fitting > 1
            ? `${fitting} av dina kort gällde ${day}. Välj det du reste på.`
            : anyValid
              ? `Pengarna går till kortet som gällde ${day}.`
            : `Inget av dina sparade kort gällde ${day}. Lägg in kortet du reste på.`}
      </p>

      {cards.length > 0 && (
        <ul className="mt-4 space-y-2" role="radiogroup" aria-label="Movingo-kortet du reste på">
          {cards.map((card) => {
            const ok = validOn(card, tripDate)
            const on = selected === card.cardId
            return (
              <li key={card.cardId}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!ok}
                  onClick={() => onSelect(card.cardId)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
                    on ? "border-primary bg-primary-soft/60" : "border-border hover:bg-muted/50",
                    !ok && "cursor-not-allowed opacity-60 hover:bg-transparent"
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex h-8 w-12 shrink-0 items-end rounded-md p-1",
                      ok ? "bg-primary" : "bg-muted-foreground/30"
                    )}
                  >
                    <span className="h-1 w-5 rounded-full bg-white/60" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{MOVINGO_CARD_LABELS[card.cardType]}</span>
                    <span className="block font-mono text-[12px] tracking-wider text-muted-foreground">{card.movingoId}</span>
                    <span className={cn("mt-0.5 block text-[13px]", ok ? "text-muted-foreground" : "text-destructive")}>
                      {ok
                        ? `${shortDate(card.purchaseDate)} till ${shortDate(card.expiryDate)}`
                        : card.expiryDate < tripDate
                          ? `Gick ut ${shortDate(card.expiryDate)}, före resan`
                          : `Börjar ${shortDate(card.purchaseDate)}, efter resan`}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-input"
                    )}
                  >
                    {on && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-4">
        {formOpen ? (
          <AddCardForm
            start={tripDate}
            saving={adding}
            onAdd={(card) => {
              onAdd(card)
              setFormOpen(false)
            }}
          />
        ) : (
          <QuietButton icon={<Plus className="size-4" />} onClick={() => setFormOpen(true)} disabled={adding}>
            {adding ? "Sparar kortet…" : cards.length > 0 ? "Lägg till ett annat kort" : "Lägg till kort"}
          </QuietButton>
        )}
      </div>
    </section>
  )
}
