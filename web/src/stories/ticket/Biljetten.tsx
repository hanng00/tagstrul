import { useCallback, useMemo, useState } from "react"
import { MemoryRouter } from "react-router"
import { toast } from "sonner"
import { Toaster } from "@/components/ui/sonner"
import { EXAMPLE_CARD, TIERS } from "@/data/compensation"
import { AFTERNOON, FIRST_HOUR, LAST_HOUR, MORNING, STATIONS, WINDOW_HOURS, inWindow, lateTrains, type LateTrain } from "@/data/trouble"
import {
  Choice,
  ClaimButton,
  ClaimHeader,
  ClaimHeadline,
  ClaimPage,
  ClaimProgress,
  ClaimSteps,
  DayRoller,
  DelaySlider,
  LateTrainRow,
  MoneyInput,
  PickDay,
  Question,
  QuietButton,
  SegmentedControl,
  StartPage,
  SwapButton,
  Ticket,
  TicketAmount,
  TicketNote,
  TicketPart,
  TicketRoute,
  TicketSelect,
  formatKr,
  parseCardPrice,
  tick,
  withTransition,
  type TicketOption,
} from "@/ds"

const RANGE: [number, number] = [TIERS[0].exampleKr, TIERS[2].exampleKr]
const DELAY_TIERS = [20, 40, 60].map((from, i) => ({ from, kr: TIERS[i].exampleKr }))

const DAYS = [
  { value: 30, label: "30 dagar" },
  { value: 90, label: "90 dagar" },
  { value: 365, label: "Helår" },
]

/** How many are shown before "Visa fler". */
const FIRST = 4

export interface BiljettenProps {
  from?: string
  to?: string
  /** Opens in the claim, at this step, with this many of the latest days answered. */
  step?: number
  answered?: number
  price?: string
}

const dayName = (date: string) => new Date(date).toLocaleDateString("sv-SE", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(/\./g, "")

function byDay(trains: LateTrain[]) {
  const days = new Map<string, LateTrain[]>()
  for (const t of trains) days.set(t.date, [t, ...(days.get(t.date) ?? [])])
  return [...days]
}

const hours = (h: number) => `${h}–${h + WINDOW_HOURS}`
const howLate = (t: LateTrain) => (t.minutes === null ? "Inställt" : `${t.minutes} min sent`)

/** Home from Stockholm in the afternoon, there in the morning, until the user says otherwise. */
const usualWindow = (from: string) => (from === "Stockholm C" ? AFTERNOON : MORNING)

/**
 * The start page's ticket and the first two steps of a claim, on the shared design system.
 * Pick the stations, roll through the day, tap a late train you recognise, say what your card
 * cost, and the money on the ticket follows. How many trains were late, and which departures, is
 * real (30 Nov–29 Dec 2026); the days and minutes are made up.
 */
function Flow({ from: initialFrom = "Stockholm C", to: initialTo = "Uppsala C", step: initialStep, answered = 0, price: initialPrice = "" }: BiljettenProps) {
  const [from, setFrom] = useState(initialFrom)
  const [to, setTo] = useState(initialTo)
  const [when, setWhen] = useState(() => usualWindow(initialFrom))
  const [claiming, setClaiming] = useState(initialStep !== undefined)
  const [step, setStep] = useState(initialStep ?? 0)
  /** Date → the train they were on. At most one a day. */
  const [picked, setPicked] = useState<Record<string, string | undefined>>(() =>
    Object.fromEntries(byDay((lateTrains(initialFrom, initialTo) ?? []).filter((t) => inWindow(t, usualWindow(initialFrom)))).slice(0, answered).map(([d, t]) => [d, t[0].id]))
  )
  /** The train tapped on the start page, and whether they rode it. */
  const [asked, setAsked] = useState<LateTrain>()
  const [skipped, setSkipped] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [days, setDays] = useState(30)
  const [digits, setDigits] = useState(initialPrice)

  const allTrains = useMemo(() => lateTrains(from, to), [from, to])
  const trains = allTrains?.filter((t) => inWindow(t, when))
  const price = parseCardPrice(digits)
  const known = Number.isFinite(price)
  const trip = known ? price / days : EXAMPLE_CARD.price / EXAMPLE_CARD.days
  const kr = (t: LateTrain) => Math.round(trip * t.share)
  const mine = (trains ?? []).filter((t) => picked[t.date] === t.id)
  const total = mine.reduce((sum, t) => sum + kr(t), 0)

  const change = (next: { from?: string; to?: string; when?: number }) => {
    setPicked({})
    setShowAll(false)
    if (next.from) setFrom(next.from)
    if (next.to) setTo(next.to)
    if (next.when !== undefined) setWhen(next.when)
  }
  const swap = () => {
    tick()
    // Home is the other end of the day. Midday stays where it is.
    change({ from: to, to: from, when: when <= 9 ? AFTERNOON : when >= 15 ? MORNING : when })
  }
  const stationOptions = (end: "from" | "to"): TicketOption[] =>
    STATIONS.map((s) => {
      const other = end === "from" ? to : from
      const direct = end === "from" ? lateTrains(s, to) : lateTrains(from, s)
      return { value: s, label: s.replace(/ C$/, ""), hint: s === other ? "Byt håll" : direct ? undefined : "Med byte" }
    })

  const claim = (train?: LateTrain) =>
    withTransition(() => {
      window.scrollTo(0, 0)
      setPicked({})
      setAsked(train)
      setSkipped(false)
      setShowAll(false)
      setStep(0)
      setClaiming(true)
    })
  const goTo = useCallback((i: number) => {
    ;(document.activeElement as HTMLElement | null)?.blur()
    setStep(i)
  }, [])
  const back = () => (step > 0 ? goTo(step - 1) : withTransition(() => setClaiming(false)))
  const next = () => (step === 0 ? goTo(1) : toast("Hit är flödet byggt. Resten av frågorna kommer sen."))

  if (claiming && trains?.length) {
    const others = byDay(trains.filter((t) => t.date !== asked?.date))
    return (
      <ClaimPage
        header={<ClaimProgress onBack={back} step={step + 1} of={6} />}
        top={
          <Ticket>
            <TicketPart slim>
              <TicketRoute from={from} to={to} when={hours(when)} />
            </TicketPart>
            <TicketPart>
              {mine.length === 0 ? (
                <TicketAmount big range={RANGE} note="per sen resa" />
              ) : (
                <TicketAmount big kr={total} approx={!known} note={`för ${mine.length === 1 ? "en resa" : `${mine.length} resor`}${known ? "" : ", exakt när vi vet kortpriset"}`} />
              )}
            </TicketPart>
          </Ticket>
        }
        action={
          <ClaimButton disabled={step === 0 ? mine.length === 0 : !known} onClick={next}>
            Fortsätt
          </ClaimButton>
        }
      >
        <ClaimSteps
          index={step}
          onIndex={setStep}
          steps={[
            <Question
              title={asked ? `Åkte du med ${asked.time}?` : "Vilka åkte du med?"}
              reason={asked ? `${dayName(asked.date)}. ${howLate(asked)}.` : "Hoppa över dagar du inte reste."}
            >
              {asked && (
                <div role="radiogroup" aria-label="Åkte du med?" className="space-y-2">
                  <Choice
                    label="Ja, jag åkte med"
                    selected={picked[asked.date] === asked.id}
                    onSelect={() => {
                      setSkipped(false)
                      setPicked((p) => ({ ...p, [asked.date]: asked.id }))
                    }}
                  />
                  <Choice
                    label="Nej, jag avstod för att det var sent"
                    selected={skipped}
                    onSelect={() => {
                      setSkipped(true)
                      setPicked((p) => ({ ...p, [asked.date]: undefined }))
                    }}
                  />
                  {skipped && <p className="animate-fade-in pt-1 text-body text-muted-foreground">Vi vet inte än om du kan få pengar när du avstått, så den räknas inte med.</p>}
                </div>
              )}
              {asked && others.length > 0 && <h3 className="pt-6 text-lead">Åkte du fler gånger?</h3>}
              {others.slice(0, showAll ? undefined : FIRST).map(([date, list]) => {
                const on = list.find((t) => t.id === picked[date])
                return (
                  <PickDay
                    key={date}
                    day={dayName(date)}
                    amount={on && formatKr(kr(on))}
                    trains={list.map((t) => ({ id: t.id, time: t.time, detail: t.minutes === null ? "inställt" : `${t.minutes} min` }))}
                    picked={picked[date]}
                    onPick={(id) => setPicked((p) => ({ ...p, [date]: id }))}
                  />
                )
              })}
              {!showAll && others.length > FIRST && <QuietButton onClick={() => setShowAll(true)}>Visa {others.length - FIRST} dagar till</QuietButton>}
            </Question>,
            ...(mine.length > 0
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
              <div className="flex items-center justify-between gap-2">
                <TicketSelect label="Från" value={from} options={stationOptions("from")} onChange={(s) => (s === to ? swap() : change({ from: s }))} />
                <SwapButton onClick={swap} />
                <TicketSelect label="Till" value={to} options={stationOptions("to")} onChange={(s) => (s === from ? swap() : change({ to: s }))} align="end" />
              </div>
            </TicketPart>
            <TicketPart>
              {!allTrains || !trains ? (
                <TicketNote title="Byter du tåg?">Inget tåg går hela vägen. Välj en del av resan i taget.</TicketNote>
              ) : (
                <DayRoller
                  times={allTrains.map((t) => t.time)}
                  hour={when}
                  onHour={(h) => {
                    setWhen(h)
                    setShowAll(false)
                  }}
                  first={FIRST_HOUR}
                  last={LAST_HOUR}
                  span={WINDOW_HOURS}
                  title={hours(when)}
                  note={`${trains.length === 0 ? "Inga sena tåg" : trains.length === 1 ? "1 sent tåg" : `${trains.length} sena tåg`} senaste 30 dagarna`}
                />
              )}
            </TicketPart>
          </Ticket>
        </>
      }
      action={
        <ClaimButton disabled={!trains?.length} onClick={() => claim()}>
          Kräv {RANGE[0]}–{formatKr(RANGE[1])} per resa
        </ClaimButton>
      }
    >
      {trains && (
        <section className="mb-16">
          <h2 className="text-title">{trains.length > 0 ? "Känner du igen något?" : `Inget strul ${hours(when)}`}</h2>
          <p className="mt-2 mb-6 text-body text-muted-foreground">{trains.length > 0 ? "Tryck på ett tåg du skulle med." : "Dra vidare genom dagen på biljetten."}</p>
          <div className="space-y-2">
            {trains.slice(0, showAll ? undefined : FIRST).map((t) => (
              <LateTrainRow key={t.id} time={t.time} day={dayName(t.date)} late={howLate(t)} amount={`ca ${formatKr(kr(t))}`} onClick={() => claim(t)} />
            ))}
          </div>
          {!showAll && trains.length > FIRST && (
            <div className="mt-2">
              <QuietButton onClick={() => setShowAll(true)}>Visa {trains.length - FIRST} till</QuietButton>
            </div>
          )}
        </section>
      )}
      <h2 className="text-title">Hur sent blev det?</h2>
      <p className="mt-3 mb-12 text-body text-muted-foreground">Dra i tåget. Räknat på ett 30-dagarskort för {formatKr(EXAMPLE_CARD.price)}.</p>
      <DelaySlider tiers={DELAY_TIERS} />
    </StartPage>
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
