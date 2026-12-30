import { useCallback, useMemo, useState } from "react"
import { MemoryRouter } from "react-router"
import { EXAMPLE_CARD } from "@/data/compensation"
import { AFTERNOON, DATES, FIRST_HOUR, LAST_HOUR, MORNING, STATIONS, WINDOW_HOURS, YESTERDAY, cardPrice, inWindow, lateTrains, type LateTrain } from "@/data/trouble"
import {
  AskInput,
  Choice,
  ClaimButton,
  ClaimHeader,
  ClaimHeadline,
  ClaimPage,
  ClaimProgress,
  ClaimSteps,
  MoneyInput,
  Note,
  Question,
  SegmentedControl,
  StartPage,
  SwapButton,
  Ticket,
  TicketAmount,
  TicketNote,
  TicketPart,
  TicketRoute,
  TicketSelect,
  Wheel,
  Wheels,
  formatKr,
  parseCardPrice,
  tick,
  withTransition,
  type TicketOption,
} from "@/ds"

const DAYS = [
  { value: 30, label: "30 dagar" },
  { value: 90, label: "90 dagar" },
  { value: 365, label: "Helår" },
]

const PROTOTYPE = "Prototyp. Skriv inget riktigt, inget skickas."

export interface BiljettenProps {
  from?: string
  to?: string
  /** Opens in the claim, at this step, with the first train picked. */
  step?: number
}

const dayName = (date: string) =>
  date === YESTERDAY ? "Igår" : new Date(date).toLocaleDateString("sv-SE", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(/\./g, "").replace(/^./, (c) => c.toUpperCase())

const hours = (h: number) => `${h}–${h + WINDOW_HOURS}`
const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i)
const lateness = (t: LateTrain) => (t.minutes === null ? "inställt" : `${t.minutes} min sent`)
const station = (s: string) => s.replace(/ C$/, "")

/** Home from Stockholm in the afternoon, there in the morning, until the user says otherwise. */
const usualWindow = (from: string) => (from === "Stockholm C" ? AFTERNOON : MORNING)

/** The late day closest to the one asked for: same time of day if there is one, else any. */
function nearest(trains: LateTrain[], date: string, hour: number) {
  const daysOff = (t: LateTrain) => Math.abs(Date.parse(t.date) - Date.parse(date))
  const closest = (list: LateTrain[]) => [...list].sort((a, b) => daysOff(a) - daysOff(b))[0] as LateTrain | undefined
  const same = closest(trains.filter((t) => inWindow(t, hour)))
  if (same) return { date: same.date, hour }
  const other = closest(trains)
  return other && { date: other.date, hour: Math.min(LAST_HOUR, Math.max(FIRST_HOUR, Number(other.time.slice(0, 2)))) }
}

/**
 * The start page and a whole claim, on the shared design system. One trip:
 * a route, a day and roughly when, already set to the latest late one. More trips come in the
 * app. How many trains were late, and which departures, is real (30 Nov–29 Dec 2026); the
 * days and minutes are made up.
 */
function Flow({ from: initialFrom = "Stockholm C", to: initialTo = "Uppsala C", step: initialStep }: BiljettenProps) {
  const [from, setFrom] = useState(initialFrom)
  const [to, setTo] = useState(initialTo)
  const [at, setAt] = useState(() => nearest(lateTrains(initialFrom, initialTo) ?? [], YESTERDAY, usualWindow(initialFrom)) ?? { date: YESTERDAY, hour: usualWindow(initialFrom) })
  const [claiming, setClaiming] = useState(initialStep !== undefined)
  const [step, setStep] = useState(initialStep ?? 0)
  /** The furthest question opened, so they can swipe back and forth up to it. */
  const [reached, setReached] = useState(initialStep ?? 0)
  const [done, setDone] = useState(false)

  const all = useMemo(() => lateTrains(from, to), [from, to])
  const trains = useMemo(() => (all ?? []).filter((t) => t.date === at.date && inWindow(t, at.hour)).reverse(), [all, at])
  const [answer, setAnswer] = useState<string | undefined>(() => (initialStep ? trains[0]?.id : undefined))
  const [days, setDays] = useState(30)
  /** What they typed. Until then we suggest the usual price, if we know it. */
  const [typed, setTyped] = useState<string>()

  const suggested = days === 30 ? cardPrice(from, to) : undefined
  const digits = typed ?? String(suggested ?? "")
  const price = parseCardPrice(digits)
  const known = Number.isFinite(price)
  const trip = known ? price / days : EXAMPLE_CARD.price / EXAMPLE_CARD.days
  const kr = (t: LateTrain) => Math.round(trip * t.share)
  const mine = trains.find((t) => t.id === answer)
  const best = Math.max(0, ...trains.map(kr))

  const goRoute = (nextFrom: string, nextTo: string, hour = at.hour) => {
    setFrom(nextFrom)
    setTo(nextTo)
    setAt((now) => nearest(lateTrains(nextFrom, nextTo) ?? [], now.date, hour) ?? now)
  }
  const swap = () => {
    tick()
    // Home is the other end of the day. Midday stays where it is.
    goRoute(to, from, at.hour <= 9 ? AFTERNOON : at.hour >= 15 ? MORNING : at.hour)
  }
  const stationOptions = (end: "from" | "to"): TicketOption[] =>
    STATIONS.map((s) => {
      const other = end === "from" ? to : from
      const runs = end === "from" ? lateTrains(s, to) : lateTrains(from, s)
      return { value: s, label: station(s), hint: s === other ? "Byt håll" : runs ? undefined : "Med byte" }
    })

  const claim = () =>
    withTransition(() => {
      window.scrollTo(0, 0)
      setAnswer(undefined)
      setStep(0)
      setReached(0)
      setDone(false)
      setClaiming(true)
    })
  const goTo = useCallback((i: number) => {
    ;(document.activeElement as HTMLElement | null)?.blur()
    setReached((r) => Math.max(r, i))
    setStep(i)
  }, [])
  const home = () => withTransition(() => setClaiming(false))

  if (claiming && trains.length > 0) {
    const [only] = trains
    const skip = <Choice label={trains.length === 1 ? "Nej, jag avstod för att det var sent" : "Inget, jag avstod för att det var sent"} selected={answer === "skipped"} onSelect={() => setAnswer("skipped")} />
    const pick = (t: LateTrain) => {
      setAnswer(t.id)
      // Long enough to see the answer land, then on.
      window.setTimeout(() => goTo(1), 350)
    }
    const ticket = (
      <Ticket>
        <TicketPart slim>
          <TicketRoute from={from} to={to} when={dayName(at.date)} />
        </TicketPart>
        <TicketPart>
          <TicketAmount
            big
            kr={answer === "skipped" ? 0 : mine ? kr(mine) : best}
            approx={!done && step < 2 && typed === undefined && answer !== "skipped"}
            note={done ? "på väg till din Swish" : mine ? `${mine.time}, ${lateness(mine)}` : `mellan ${hours(at.hour)}`}
          />
        </TicketPart>
      </Ticket>
    )
    if (done) {
      const more = (all ?? []).filter((t) => inWindow(t, at.hour)).length - 1
      return (
        <ClaimPage header={<ClaimProgress onBack={home} step={1} of={1} />} top={ticket} action={<ClaimButton onClick={home}>Hitta ett sent tåg till</ClaimButton>}>
          <ClaimSteps
            index={0}
            onIndex={() => {}}
            steps={[
              <Question
                title="Klart. Nästa gång räcker ett tryck."
                reason={`Allt är sparat, och vi säger till när pengarna kommer.${more > 0 ? ` Vi hittade ${more} sena tåg till mellan ${hours(at.hour)} på din sträcka. I appen kan du kräva flera på en gång.` : ""}`}
              >
                {null}
              </Question>,
            ]}
          />
        </ClaimPage>
      )
    }
    const questions = [
      <Question title="Vart når vi dig?" reason="Vi sparar kravet och säger till när pengarna kommer.">
        <AskInput label="E-post" inputMode="email" />
        <Note>{PROTOTYPE}</Note>
      </Question>,
      <Question title="Skriv koden från mejlet" reason="Då vet vi att adressen är din.">
        <AskInput label="Kod, 6 siffror" inputMode="numeric" maxLength={6} />
        <Note>{PROTOTYPE}</Note>
      </Question>,
      <Question title="Vart ska pengarna?" reason="Tågbolaget betalar direkt till din Swish.">
        <AskInput label="Mobilnummer" inputMode="tel" />
        <Note>{PROTOTYPE}</Note>
      </Question>,
      <Question title="Vem ska ha pengarna?" reason="Tågbolaget behöver veta vem de betalar till.">
        <AskInput label="För- och efternamn" />
        <AskInput label="Personnummer" inputMode="numeric" placeholder="ÅÅMMDD-XXXX" />
        <Note>{PROTOTYPE}</Note>
      </Question>,
      <Question title="Sista: ditt kortnummer" reason="Det visar att du hade en giltig biljett.">
        <AskInput label="Movingo-kortnummer" autoCapitalize="characters" />
        <Note>{PROTOTYPE}</Note>
      </Question>,
    ]
    const count = 2 + questions.length
    const next = () => (step === count - 1 ? withTransition(() => setDone(true)) : goTo(step + 1))
    return (
      <ClaimPage
        header={<ClaimProgress onBack={() => (step > 0 ? goTo(step - 1) : home())} step={step + 1} of={count + 1} />}
        top={ticket}
        action={
          answer === "skipped" ? (
            <ClaimButton onClick={home}>Välj en annan dag</ClaimButton>
          ) : (
            <ClaimButton disabled={!mine || (step === 1 && !known)} onClick={next}>
              {step === count - 1 ? "Skicka kravet" : "Fortsätt"}
            </ClaimButton>
          )
        }
      >
        <ClaimSteps
          index={step}
          onIndex={setStep}
          steps={[
            <Question
              title={trains.length === 1 ? `Åkte du med ${only.time}?` : "Vilket åkte du med?"}
              reason={trains.length === 1 ? `Det var ${lateness(only)}. Kravet gäller ett visst tåg.` : "Kravet gäller ett visst tåg."}
            >
              <div role="radiogroup" aria-label="Åkte du med?" className="space-y-2">
                {trains.map((t) => (
                  <Choice
                    key={t.id}
                    label={trains.length === 1 ? "Ja, jag åkte med" : `${t.time}, ${lateness(t)}`}
                    amount={trains.length === 1 ? undefined : formatKr(kr(t))}
                    selected={answer === t.id}
                    onSelect={() => pick(t)}
                  />
                ))}
                {skip}
              </div>
              {answer === "skipped" && <p className="animate-fade-in text-body text-muted-foreground">Vi vet inte än om du kan få pengar när du avstått, så vi kan inte kräva något för den här resan.</p>}
            </Question>,
            ...(mine
              ? [
                  <Question
                    title="Vad kostade ditt kort?"
                    reason={suggested && typed === undefined ? `Du får tillbaka en del av priset. Ett 30-dagarskort ${station(from)}–${station(to)} kostar ${formatKr(suggested)}. Ändra om ditt var annat.` : "Du får tillbaka en del av priset, så det avgör beloppet."}
                  >
                    <SegmentedControl
                      label="Kortets längd"
                      value={days}
                      onChange={(d) => {
                        setDays(d)
                        setTyped(undefined)
                      }}
                      options={DAYS}
                    />
                    <MoneyInput label="Kortets pris i kronor" value={digits} onChange={setTyped} placeholder="0" />
                  </Question>,
                  ...questions,
                ].slice(0, reached)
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
            <TicketPart slim>
              <div className="flex items-center justify-between gap-2">
                <TicketSelect label="Från" value={from} options={stationOptions("from")} onChange={(s) => (s === to ? swap() : goRoute(s, to))} />
                <SwapButton onClick={swap} />
                <TicketSelect label="Till" value={to} options={stationOptions("to")} onChange={(s) => (s === from ? swap() : goRoute(from, s))} align="end" />
              </div>
            </TicketPart>
            <TicketPart slim>
              {all === null ? (
                <TicketNote title="Byter du tåg?">Inget tåg går hela vägen. Välj en del av resan i taget.</TicketNote>
              ) : (
                <Wheels>
                  <Wheel
                    label="Dag"
                    value={at.date}
                    onChange={(date) => setAt((now) => ({ ...now, date }))}
                    options={DATES.map((d) => ({ value: d, label: dayName(d), marked: all.some((t) => t.date === d && inWindow(t, at.hour)) }))}
                  />
                  <Wheel
                    label="Ungefär klockan"
                    value={at.hour}
                    onChange={(hour) => setAt((now) => ({ ...now, hour }))}
                    options={HOURS.map((h) => ({ value: h, label: hours(h), marked: all.some((t) => t.date === at.date && inWindow(t, h)) }))}
                  />
                </Wheels>
              )}
            </TicketPart>
            {all !== null && (
              <TicketPart slim>
                <TicketAmount
                  kr={best}
                  approx={best > 0}
                  note={trains.length === 0 ? "Inget tåg var sent då" : trains.length === 1 ? `${trains[0].time} var ${lateness(trains[0])}` : `${trains.length} tåg var sena, du väljer ditt sen`}
                />
              </TicketPart>
            )}
          </Ticket>
        </>
      }
      note="Sen håller vi koll på alla dina resor."
      action={
        trains.length > 0 || !all?.length ? (
          <ClaimButton disabled={!all?.length} onClick={claim}>
            Kräv pengarna
          </ClaimButton>
        ) : (
          <ClaimButton onClick={() => setAt((now) => nearest(all, now.date, now.hour) ?? now)}>Visa närmaste sena tåg</ClaimButton>
        )
      }
    />
  )
}

export function Biljetten(props: BiljettenProps) {
  return (
    <MemoryRouter>
      <Flow {...props} />
    </MemoryRouter>
  )
}
