import { useState } from "react"
import { useNavigate } from "react-router"
import { TIERS } from "@/data/compensation"
import { TROUBLE } from "@/data/trouble"
import { ClaimButton, ClaimHeader, ClaimHeadline, ClaimPage, ListCard, ListRow, Sheet, Ticket, TicketAmount, TicketPart, TicketRoute, TicketTrouble } from "@/ds"

const short = (s: string) => s.replace(/ C$/, "")

/** The start page's first screen: pick your route on the ticket, see what it owes you, claim. */
export function TicketStart({ initial = 0 }: { initial?: number }) {
  const navigate = useNavigate()
  const [route, setRoute] = useState(TROUBLE[initial])
  const [picking, setPicking] = useState(false)
  const swap = () => setRoute(TROUBLE.find((r) => r.from === route.to && r.to === route.from) ?? route)

  return (
    <>
      <ClaimPage
        header={<ClaimHeader action={{ label: "Logga in", to: "/login" }} />}
        top={
          <>
            <ClaimHeadline>
              Sent tåg?
              <br />
              Pengar tillbaka.
            </ClaimHeadline>
            <Ticket>
              <TicketPart>
                <TicketRoute from={route.from} to={route.to} onPick={() => setPicking(true)} onSwap={swap} />
              </TicketPart>
              <TicketPart>
                <TicketTrouble {...route} />
              </TicketPart>
              <TicketPart>
                <TicketAmount amount={`${TIERS[0].exampleKr}–${TIERS[2].exampleKr} kr`} note="tillbaka per sent tåg, med Movingo" />
              </TicketPart>
            </Ticket>
          </>
        }
        action={<ClaimButton onClick={() => navigate(`/krav?${new URLSearchParams({ fran: route.from, till: route.to })}`)}>Kräv pengarna</ClaimButton>}
      />
      {picking && (
        <Sheet title="Vilken sträcka åker du?" onClose={() => setPicking(false)}>
          <ListCard>
            {TROUBLE.map((r) => (
              <ListRow
                key={r.from + r.to}
                title={`${short(r.from)} – ${short(r.to)}`}
                onClick={() => {
                  setRoute(r)
                  setPicking(false)
                }}
              />
            ))}
          </ListCard>
        </Sheet>
      )}
    </>
  )
}
