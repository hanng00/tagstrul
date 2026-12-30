import { useState } from "react"
import { useSearchParams } from "react-router"
import { toast } from "sonner"
import { EXAMPLE_CARD } from "@/data/compensation"
import { ClaimButton, ClaimPage, ClaimProgress, MoneyInput, Question, SegmentedControl, Ticket, TicketAmount, TicketPart, TicketRoute, formatKr, parseCardPrice } from "@/ds"

/** Made up: two trains the user has ticked, 24 and 44 min late, as shares of the trip price. */
const PICKED = [0.5, 0.75]

const DAYS = [
  { value: 30, label: "30 dagar" },
  { value: 90, label: "90 dagar" },
  { value: 365, label: "Helår" },
]

const owed = (price: number, days: number) => PICKED.reduce((sum, share) => sum + Math.round((price / days) * share), 0)

/** The first question of a claim. The ticket stays on top and its amount turns exact. */
export function CardPriceQuestion({ initialPrice = "" }: { initialPrice?: string }) {
  const [params] = useSearchParams()
  const [days, setDays] = useState(30)
  const [digits, setDigits] = useState(initialPrice)
  const price = parseCardPrice(digits)
  const known = Number.isFinite(price)

  return (
    <ClaimPage
      header={<ClaimProgress back={{ label: "Ditt tåg", to: "/" }} step={1} of={5} />}
      top={
        <Ticket>
          <TicketPart collapses>
            <TicketRoute from={params.get("fran") ?? "Stockholm C"} to={params.get("till") ?? "Uppsala C"} />
          </TicketPart>
          <TicketPart>
            <TicketAmount
              big
              amount={known ? formatKr(owed(price, days)) : `ca ${formatKr(owed(EXAMPLE_CARD.price, EXAMPLE_CARD.days))}`}
              note={known ? "för 2 sena tåg, räknat på ditt kort" : "för 2 sena tåg, på ett vanligt 30-dagarskort"}
            />
          </TicketPart>
        </Ticket>
      }
      action={
        <ClaimButton disabled={!known} onClick={() => toast("Här slutar steg 1. Resten av frågorna kommer i steg 2.")}>
          Fortsätt
        </ClaimButton>
      }
    >
      <Question title="Vad kostade ditt kort?" reason="Du får tillbaka en del av priset, så det avgör beloppet.">
        <SegmentedControl label="Kortets längd" value={days} onChange={setDays} options={DAYS} />
        <MoneyInput label="Kortets pris i kronor" value={digits} onChange={setDigits} placeholder="2 560" />
      </Question>
    </ClaimPage>
  )
}
