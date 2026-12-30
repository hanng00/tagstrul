import { useCallback, useState } from "react"
import { MemoryRouter } from "react-router"
import { toast } from "sonner"
import { Toaster } from "@/components/ui/sonner"
import { EXAMPLE_CARD, TIERS } from "@/data/compensation"
import { STATIONS, troubleBetween } from "@/data/trouble"
import {
  ClaimButton,
  ClaimHeader,
  ClaimHeadline,
  ClaimPage,
  ClaimProgress,
  ClaimSteps,
  DelaySlider,
  MoneyInput,
  PickTrain,
  Question,
  SegmentedControl,
  Sheet,
  StartPage,
  StationList,
  Ticket,
  TicketAmount,
  TicketNote,
  TicketPart,
  TicketRoute,
  TicketStub,
  TicketTrouble,
  formatKr,
  parseCardPrice,
  tick,
  withTransition,
} from "@/ds"

const RANGE: [number, number] = [TIERS[0].exampleKr, TIERS[2].exampleKr]
const DELAY_TIERS = [20, 40, 60].map((from, i) => ({ from, kr: TIERS[i].exampleKr }))

/** Made up: the days and minutes. How many there are of them is real, per route. */
const LATE = [
  { day: "mån 28 dec", detail: "24 min sent", share: 0.5 },
  { day: "fre 18 dec", detail: "44 min sent", share: 0.75 },
  { day: "tor 10 dec", detail: "Inställt", share: 1 },
  { day: "tis 8 dec", detail: "31 min sent", share: 0.5 },
  { day: "fre 4 dec", detail: "27 min sent", share: 0.5 },
  { day: "tis 1 dec", detail: "52 min sent", share: 0.75 },
]

const DAYS = [
  { value: 30, label: "30 dagar" },
  { value: 90, label: "90 dagar" },
  { value: 365, label: "Helår" },
]

export interface BiljettenProps {
  from?: string
  to?: string
  /** Opens in the claim, at this step, with these trains ticked. */
  step?: number
  picked?: number[]
  price?: string
}

/**
 * The start page's ticket and the first two steps of a claim, on the shared design system.
 * One object all the way: tear its stub off, tick your trains, say what your card cost, and
 * the money on the ticket follows. The train counts are real (30 Nov–29 Dec 2026); the days
 * and minutes are made up.
 */
function Flow({ from: initialFrom = "Stockholm C", to: initialTo = "Uppsala C", step: initialStep, picked: initialPicked = [], price: initialPrice = "" }: BiljettenProps) {
  const [from, setFrom] = useState(initialFrom)
  const [to, setTo] = useState(initialTo)
  const [claiming, setClaiming] = useState(initialStep !== undefined)
  const [torn, setTorn] = useState(false)
  const [picking, setPicking] = useState<"from" | "to" | null>(null)
  const [step, setStep] = useState(initialStep ?? 0)
  const [picked, setPicked] = useState(initialPicked)
  const [days, setDays] = useState(30)
  const [digits, setDigits] = useState(initialPrice)

  const trouble = troubleBetween(from, to)
  const claimable = typeof trouble === "object"
  const price = parseCardPrice(digits)
  const known = Number.isFinite(price)
  const trip = known ? price / days : EXAMPLE_CARD.price / EXAMPLE_CARD.days
  const kr = (i: number) => Math.round(trip * LATE[i].share)
  const total = picked.reduce((sum, i) => sum + kr(i), 0)

  const swap = () => {
    tick()
    setPicked([])
    setFrom(to)
    setTo(from)
  }
  const pick = (station: string) => {
    // Choosing the station at the other end means you go the other way.
    if (station === (picking === "from" ? to : from)) swap()
    else {
      setPicked([])
      if (picking === "from") setFrom(station)
      else setTo(station)
    }
    setPicking(null)
  }
  const other = picking === "from" ? to : from
  const direct = (s: string) => (picking === "from" ? troubleBetween(s, to) : troubleBetween(from, s)) !== "noDirectTrain"

  const claim = () => {
    if (torn) return
    tick()
    setTorn(true)
    setTimeout(
      () =>
        withTransition(() => {
          window.scrollTo(0, 0)
          setStep(0)
          setClaiming(true)
          setTorn(false)
        }),
      260
    )
  }
  const goTo = useCallback((i: number) => {
    ;(document.activeElement as HTMLElement | null)?.blur()
    setStep(i)
  }, [])
  const back = () => (step > 0 ? goTo(step - 1) : withTransition(() => setClaiming(false)))
  const next = () => (step === 0 ? goTo(1) : toast("Hit är flödet byggt. Resten av frågorna kommer sen."))

  if (claiming && claimable) {
    const trains = LATE.slice(0, trouble.times)
    return (
      <ClaimPage
        header={<ClaimProgress onBack={back} step={step + 1} of={6} />}
        top={
          <Ticket>
            <TicketPart slim>
              <TicketRoute from={from} to={to} />
            </TicketPart>
            <TicketPart>
              {picked.length === 0 ? (
                <TicketAmount big range={RANGE} note="per sent tåg" />
              ) : (
                <TicketAmount big kr={total} approx={!known} note={`för ${picked.length === 1 ? "ett tåg" : `${picked.length} tåg`}${known ? "" : ", exakt när vi vet kortpriset"}`} />
              )}
            </TicketPart>
          </Ticket>
        }
        action={
          <ClaimButton disabled={step === 0 ? picked.length === 0 : !known} onClick={next}>
            Fortsätt
          </ClaimButton>
        }
      >
        <ClaimSteps
          index={step}
          onIndex={setStep}
          steps={[
            <Question title="Var du med?" reason={`Så ofta strulade ${trouble.time} senaste 30 dagarna. Välj dem du skulle åka med.`}>
              {trains.map((t, i) => (
                <PickTrain
                  key={t.day}
                  day={t.day}
                  detail={t.detail}
                  amount={formatKr(kr(i))}
                  on={picked.includes(i)}
                  onToggle={() => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}
                />
              ))}
            </Question>,
            ...(picked.length > 0
              ? [
                  <Question title="Vad kostade ditt kort?" reason="Du får tillbaka en del av priset, så det avgör beloppet.">
                    <SegmentedControl label="Kortets längd" value={days} onChange={setDays} options={DAYS} />
                    <MoneyInput label="Kortets pris i kronor" value={digits} onChange={setDigits} placeholder="2 560" />
                  </Question>,
                ]
              : []),
          ]}
        />
      </ClaimPage>
    )
  }

  return (
    <>
      <StartPage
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
                <TicketRoute from={from} to={to} onPick={setPicking} onSwap={swap} />
              </TicketPart>
              <TicketPart>
                {trouble === "noDirectTrain" ? (
                  <TicketNote title="Byter du tåg?">Inget tåg går hela vägen. Välj en del av resan i taget.</TicketNote>
                ) : trouble === "none" ? (
                  <TicketNote title="Inget strul.">Inget tåg i rusningen var 20 min sent. Senaste 30 dagarna.</TicketNote>
                ) : (
                  <TicketTrouble {...trouble} />
                )}
              </TicketPart>
              {claimable && (
                <TicketStub torn={torn} onTear={claim}>
                  <TicketAmount range={RANGE} note="per sent tåg. Riv av och kräv" />
                </TicketStub>
              )}
            </Ticket>
          </>
        }
        action={
          <ClaimButton disabled={!claimable} onClick={claim}>
            Kräv pengarna
          </ClaimButton>
        }
      >
        <h2 className="text-title">Hur sent blev det?</h2>
        <p className="mt-3 mb-12 text-body text-muted-foreground">Dra i tåget. Räknat på ett 30-dagarskort för {formatKr(EXAMPLE_CARD.price)}.</p>
        <DelaySlider tiers={DELAY_TIERS} />
      </StartPage>
      {picking && (
        <Sheet title={picking === "from" ? "Var åker du från?" : "Vart ska du?"} onClose={() => setPicking(null)}>
          <StationList
            stations={STATIONS}
            current={picking === "from" ? from : to}
            onPick={pick}
            hint={(s) => (s === other ? "Byt håll" : direct(s) ? undefined : "Med byte")}
          />
        </Sheet>
      )}
    </>
  )
}

export function Biljetten(props: BiljettenProps) {
  return (
    <MemoryRouter>
      <Flow {...props} />
      <Toaster position="top-center" />
    </MemoryRouter>
  )
}
