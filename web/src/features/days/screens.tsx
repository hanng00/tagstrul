import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"
import { Link } from "react-router"
import {
  Arrow, Avatar, Back, Btn, CardMeter, Check, Dropdown, FactRow, Field, Head, Heading, HoursSlider, Money, MonthMoney, MonthStrip, Progress, RoutePicker, Row, Select, SwitchRow, Text, TextLink,
  TicketIcon, Title, WeeksGrid, type DayCell,
} from "@/ds/day"
import { AllTrains, DayPanel } from "./DayPanel"
import { HomeSections } from "./HomeSections"
import { Often, Section } from "@/components/InfoPage"
import { cardDays, clock, COMMON_STATIONS, initials, num, PAYER, perDay, resor, routeKey, STATIONS, type Card, type Commute, type Route } from "./trains"
import { chooseLook, savedLook, type Look } from "@/lib/look"
import { useDays } from "./use-days"
import type { Screen } from "./state"

/** Only in Storybook, where nothing is sent. */
function PrototypeNote() {
  const { live } = useDays()
  return live ? null : (
    <Text small className="mt-5">
      Prototyp. Lämna fälten tomma, inget skickas.
    </Text>
  )
}
const cardName = (c: Pick<Card, "days" | "per">) => (c.per === 10 ? "5 dagar på 30" : cardDays(c.days) === 365 ? "Årskort" : `${cardDays(c.days)} dagar`)
const LOGIN_CODE = { label: "Koden vi mejlade", inputMode: "numeric", maxLength: 8, autoComplete: "one-time-code" } as const

function BackTo({ to, children }: { to: Screen; children: ReactNode }) {
  const { go } = useDays()
  return <Head left={<Back onClick={() => go(to, true)}>{children}</Back>} />
}

/* ---- The days: the screen every way in shares ---- */

/** What a day looks like in the calendar: money to claim, or how far a claim has come. */
function useCell() {
  const { s, v, cal } = useDays()
  const picks = s.picks.map(v.find)
  const sent = v.sentIds.map(v.find)
  return (i: number): DayCell => {
    const base = { i, date: cal.dayOfMonth(i), name: cal.name(i), future: i > cal.today }
    const mine = picks.filter((t) => t.day === i)
    if (mine.length) return { ...base, tone: "picked", text: num(mine.reduce((n, t) => n + v.kr(t), 0)) }
    const day = v.onDay(i)
    const late = day.filter((t) => v.worth(t) && v.inHours(t) && !s.skipped[t.id])
    const waiting = day.filter((t) => v.waits(t) && v.inHours(t) && !s.skipped[t.id])
    const text = late.length ? num(Math.max(...late.map(v.kr))) : undefined
    if (late.some(v.claimable)) return { ...base, tone: "open", text }
    // Late trains, but no card for them.
    const locked = v.locked || (cal.daysLeft(i) >= 0 && text)
    const done = sent.filter((t) => t.day === i && day.some((x) => x.id === t.id)).map((t) => v.status(t.id))
    // The one furthest from done says the most: something is still on its way.
    const status = (["sent", "paid", "denied"] as const).find((x) => done.includes(x))
    // Late right now: the amount is there to see, and turns green when it can be claimed.
    if (!status && !text && waiting.length) return { ...base, tone: "locked", text: num(Math.max(...waiting.map(v.kr))) }
    return status ? { ...base, tone: status } : { ...base, tone: !text ? "none" : locked ? "locked" : "gone", text }
  }
}

function HasItCome({ small }: { small?: boolean }) {
  const { confirmPaid, notYet } = useDays()
  const size = small ? "sm" : undefined
  return (
    <div className="grid grid-cols-2 gap-3">
      <Btn size={size} onClick={confirmPaid}>Ja</Btn>
      <Btn size={size} tone="quiet" onClick={notYet}>
        Inte än
      </Btn>
    </div>
  )
}

const shareText = (paid: number) => (paid >= 1 ? "Ditt Movingo-kort har betalat sig självt" : `${Math.round(paid * 100)} % av ditt Movingo-kort är tillbaka`)

const same = (p: Route, q: Route) => routeKey(p.a, p.b) === routeKey(q.a, q.b)

/** Which route the calendar shows, with a ticket when their card covers it. Tap to look at another one. */
function WhichRoute() {
  const { s, v, cal, lookAt, go, openCommute } = useDays()
  const [open, setOpen] = useState<"routes" | "ticket" | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(null)
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null)
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("keydown", escape)
    }
  }, [open])
  const several = s.commutes.length > 1
  const only = v.shown.length === 1 ? v.shown[0] : null
  const { own, cards } = v.tickets()
  const [card, ...others] = cards
  const choose = (r: Route | null) => {
    lookAt(r)
    setOpen(null)
  }
  const mouse = (to: typeof open) => (e: ReactPointerEvent) => e.pointerType === "mouse" && open !== "routes" && setOpen(to)
  return (
    <div ref={box} className="t-which">
      <div className="t-which-line">
        <button className="t-which-route" aria-expanded={open === "routes"} onClick={() => setOpen(open === "routes" ? null : "routes")}>
          {only ? (
            <>
              {only.a} <Arrow to="both" /> {only.b}
            </>
          ) : (
            `Dina ${s.commutes.length} sträckor`
          )}
        </button>
        {card && (
          <button className="t-which-ticket" aria-label="Ditt Movingo-kort gäller här" onPointerEnter={mouse("ticket")} onPointerLeave={mouse(null)} onClick={() => setOpen("ticket")}>
            <TicketIcon />
          </button>
        )}
      </div>
      {open === "ticket" && card && (
        <div className="t-pop" data-tip role="status">
          <b>{own && others.length ? `Ditt Movingo-kort ${cal.date(s.sel)}` : "Ditt Movingo-kort gäller här"}</b>
          {cardName(card)}, från {cal.date(card.from)} till {cal.date(card.from + card.days - 1)}.
          {others.length
            ? others.map((c) => <p key={c.id} className="mt-2">Du har också ett från {cal.date(c.from)} till {cal.date(c.from + c.days - 1)}.</p>)
            : " Du kan kräva pengar för de gröna dagarna."}
        </div>
      )}
      {open === "routes" && (
        <div className="t-pop">
          {several && (
            <button className="t-pop-row" aria-current={!s.look || undefined} onClick={() => choose(null)}>
              Alla dina sträckor
            </button>
          )}
          {s.commutes.map((c) => (
            <button key={routeKey(c.a, c.b)} className="t-pop-row" aria-current={(only && same(only, c)) || undefined} onClick={() => choose(several ? { a: c.a, b: c.b } : null)}>
              {c.a}–{c.b}
              {v.ticketsFor(c).length > 0 && <TicketIcon />}
            </button>
          ))}
          <div className="t-pop-other">
            <Text small>Titta på en annan sträcka</Text>
            <RoutePicker {...(only ?? s.commutes[0])} stations={STATIONS} common={COMMON_STATIONS} onChange={(r) => lookAt(!several && same(r, s.commutes[0]) ? null : r)} />
          </div>
          <button className="t-pop-row" data-quiet onClick={() => (several ? go("profile") : openCommute(0))}>
            Dina sträckor och tider
            <i className="t-chevron" />
          </button>
        </div>
      )}
    </div>
  )
}

/** What the month has given, or on a route without a card, what it could have. */
function MonthSum() {
  const { s, v, go, pickDay } = useDays()
  if (v.locked) {
    const most = v.monthMost()
    if (!most) return null
    return (
      <p className="t-most">
        Upp till <b>{num(most)} kr</b> i {v.month.name.toLowerCase()} med Movingo
      </p>
    )
  }
  const money = v.monthMoney()
  // Nothing left to claim: the next thing to do is to look in Swish.
  const other = v.pending ? null : v.elsewhere()
  const ask = !v.left.length && !v.pending && !s.picks.length && v.due.length > 0
  return (
    <>
      {money.paid + money.way + money.left > 0 && <MonthMoney {...money} onClick={() => go("money")} />}
      {other && (
        <button className="t-why mt-3" onClick={() => pickDay(other.day)}>
          <span>
            <b className="t-strong">{num(other.kr)} kr</b> kvar att hämta i {other.month}
          </span>
          <i className="t-chevron" data-to="right" />
        </button>
      )}
      {ask && (
        <div className="mt-4">
          <Heading>Har {num(v.sum(v.due))} kr kommit?</Heading>
          <Text small className="mb-2">
            Titta i Swish efter {v.payers(v.due)}.
          </Text>
          <HasItCome small />
        </div>
      )}
    </>
  )
}

/** The month as cells, with the ones beside it drawn too, so there's something to swipe to. */
function useMonths() {
  const { v } = useDays()
  const cell = useCell()
  const at = v.months.indexOf(v.month)
  const months = v.months.map((m, n) => ({
    key: m.key,
    offset: m.offset,
    days: Array.from({ length: m.days }, (_, i) => m.first + i).map((i) => (Math.abs(n - at) < 2 ? cell(i) : { i, date: i - m.first + 1, name: "", tone: "none" as const })),
  }))
  return { months, at }
}

/** Everything needed to claim fits the first screen: which month and route, the days, and the day's trains. */
function MemberDays() {
  const { s, v, go, pickDay, pickMonth } = useDays()
  return (
    <>
      <Head frame right={<Avatar initials={initials(s.person.name)} onClick={() => go("profile")} />} />
      <MonthStrip {...useMonths()} title={v.month.name} about={<WhichRoute />} selected={s.sel} onPick={pickDay} onMonth={pickMonth} />
      <MonthSum />
      <DayPanel />
    </>
  )
}

/** The amount leads: what the route has given, or for a tip, what that train gives. */
function Lead() {
  const { s, v } = useDays()
  const { tip } = v
  if (tip)
    return (
      <>
        <Title size="sm">Åkte du också med {tip.time}?</Title>
        <div className="t-lead-money">
          <Money value={v.kr(tip)} />
          <Text>är dina om du har Movingo</Text>
        </div>
      </>
    )
  const most = v.mostNow()
  const { typical } = v.facts()
  return (
    <>
      <Title size="sm">{s.entry === "route" ? `Sent mellan ${s.route.a} och ${s.route.b}?` : s.entry === "poster" ? "Vilken dag åkte du?" : "Tåget var sent. Pengarna är dina."}</Title>
      {(most > 0 || v.pending) && (
        <div className="t-lead-money" aria-busy={v.pending || undefined}>
          <Text>Upp till</Text>
          <Money value={most} />
          <Text>
            finns att hämta på Movingo, <b className="t-strong">senaste 30 dagarna</b>.
            {typical > 0 && !v.pending && ` En daglig pendlare får runt ${num(typical)} kr.`}
          </Text>
        </div>
      )}
    </>
  )
}

/** Only this route's page can say this: the trains worth checking first. */
function WorstTrains() {
  const { s, v } = useDays()
  const { worst } = v.facts()
  if (!worst.length) return null
  return (
    <Section title="Oftast sena i rusningen" split>
      {worst.map((d) => (
        <Often key={d.time + d.to} time={d.time} to={d.to} n={d.paying} of={d.runs} />
      ))}
      <Text small className="mt-3">
        Vardagar mellan {s.route.a} och {s.route.b}, minst 20 minuter sena eller inställda. Trafikverkets tider.
      </Text>
    </Section>
  )
}

/** Someone new: the amount, the same month as in the app, and the day's trains. Their details are asked for once they have picked. */
function GuestDays() {
  const { s, v, go, setRoute, pickDay, pickMonth, logOut } = useDays()
  const { months, at } = useMonths()
  const none = v.noTrains(s.route)
  const trains = useRef<HTMLDivElement>(null)
  const pick = (i: number) => {
    pickDay(i)
    // On a small phone the day's trains start below the fold, so they come up to meet the tap.
    setTimeout(() => {
      const el = trains.current
      if (el && el.getBoundingClientRect().top > window.innerHeight * 0.62) el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
    }, 60)
  }
  return (
    <>
      <Head frame right={s.signedIn ? <button onClick={() => logOut()}>Logga ut</button> : <button onClick={() => go("login")}>Logga in</button>} />
      <div className="t-top t-home">
        <div>
          <Lead />
          <RoutePicker {...s.route} stations={STATIONS} common={COMMON_STATIONS} onChange={setRoute} />
        </div>
        <div>
          {!none && <MonthStrip months={months} at={at} title={v.month.name} selected={s.sel} onPick={pick} onMonth={pickMonth} />}
          <div ref={trains}>
            <DayPanel />
          </div>
        </div>
      </div>
      {!none && <WorstTrains />}
      <HomeSections />
    </>
  )
}

export function DaysScreen() {
  const { s } = useDays()
  if (s.peek) return <PeekMonth />
  return s.member ? <MemberDays /> : <GuestDays />
}

/** Any route's month, for you or a friend: one named train each way, every weekday. */
function PeekMonth() {
  const { s, v, cal, look, setPeek, set, save, pickDay, leavePeek, retry } = useDays()
  const q = s.peek!
  const none = v.noTrains(q)
  const trains = cal.days.flatMap((d) => v.peekDay(d.i))
  const late = trains.filter((t) => t.pays)
  const total = late.reduce((n, t) => n + v.kr(t), 0)
  const cells: DayCell[] = cal.days.map((d) => {
    const kr = v.peekDay(d.i).filter((t) => t.pays).reduce((n, t) => n + v.kr(t), 0)
    return { i: d.i, date: d.date, name: cal.name(d.i), future: d.future, tone: kr ? "open" : "none", text: kr ? (kr < 100 ? `${kr} kr` : `${kr}`) : undefined }
  })
  const day = v.peekDay(s.sel)
  return (
    <>
      <Head left={<Back onClick={leavePeek}>Tillbaka</Back>} />
      {none ? (
        <>
          <Title>Inga direkttåg här</Title>
          <Text className="mt-2">Välj den del av resan där tåget kan bli sent.</Text>
        </>
      ) : !trains.length ? (
        <>
          <Title>{v.anyFailed ? "Vi når inte tågdatan just nu" : "Räknar på tågen…"}</Title>
          {v.anyFailed && <TextLink onClick={retry}>Försök igen</TextLink>}
        </>
      ) : (
        <>
          <Money value={total} />
          <div className="mt-2">
            <Title size="sm">på 30 dagar, {Math.round((total / q.price) * 100)} % av kortet</Title>
          </div>
          <Text className="mt-2">
            Det hade tågen nedan gett. {late.length} av {trains.length} var minst 20 min sena eller inställda.
          </Text>
        </>
      )}
      <div className="my-4">
        <RoutePicker a={q.a} b={q.b} stations={STATIONS} common={COMMON_STATIONS} onChange={look} />
      </div>
      {!none && trains.length > 0 && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3">
            {v.peekLegs().map((l) => (
              <div key={l.field}>
                <span className="t-inline t-small t-quiet mb-1">
                  <Arrow to={l.field === "out" ? "right" : "left"} /> {l.to}
                </span>
                <Select
                  label={`Tid mot ${l.to}`}
                  value={String(l.dep)}
                  onChange={(x) => setPeek({ [l.field]: Number(x) })}
                  options={l.times.map((dep) => ({ value: String(dep), label: clock(dep) }))}
                />
              </div>
            ))}
          </div>
          <WeeksGrid days={cells} selected={s.sel} onPick={pickDay} />
          <section className="mt-6" aria-live="polite">
            <Heading>{cal.near(s.sel)}</Heading>
            {day.map((t) => (
              <Row
                key={t.id}
                title={
                  <span className="t-inline">
                    {t.time} <Arrow to={v.pointsLeft(t) ? "left" : "right"} /> {t.to}
                  </span>
                }
                note={t.cancelled ? `Inställt, +${t.delay} min` : t.late ? `${t.late} min sent` : "I tid"}
                end={<span className="t-row-end">{t.pays ? v.kr(t) : 0} kr</span>}
              />
            ))}
            {!day.length && <Text>{cal.weekend(s.sel) ? "Helg räknas inte med." : "De tågen gick inte den dagen."}</Text>}
          </section>
          <div className="mt-6">
            <FactRow label="Räknat på ett 30-dagarskort för" value={`${num(q.price)} kr`} raw={String(q.price)} inputMode="numeric" editing={s.edit === "peekPrice"} onEdit={() => set({ edit: "peekPrice" })} onSave={save} />
          </div>
          <Text small className="mt-3">
            Samma två tåg varje vardag. Är ett tåg inställt räknar vi med nästa som gick.
          </Text>
        </>
      )}
    </>
  )
}

export function AllScreen() {
  const { s, cal } = useDays()
  return (
    <>
      <BackTo to="days">{cal.near(s.sel)}</BackTo>
      <Title>Alla tåg</Title>
      <Text className="mt-2">{cal.name(s.sel)}. Pengar tillbaka från 20 minuter, enligt Trafikverkets tider{s.sel === cal.today && ", som uppdateras var femte minut"}.</Text>
      <AllTrains />
    </>
  )
}

/* ---- Three asks for someone new, each with its reason ---- */

function CardRoute({ card, saved = false }: { card: Partial<Card>; saved?: boolean }) {
  const { s, v, set, setCardRoute } = useDays()
  const r = v.cardRoute(card)
  if (s.edit !== "cardRoute")
    return <Row label="Kortets sträcka" title={`${r.a} och ${r.b}`} end={<TextLink onClick={() => set({ edit: "cardRoute" })}>Ändra</TextLink>} />
  return (
    <div className="py-3">
      <Text small className="mb-1.5">
        Kortets sträcka
      </Text>
      <RoutePicker {...r} stations={STATIONS} common={COMMON_STATIONS} onChange={(x) => setCardRoute(x, saved)} />
    </div>
  )
}

function CardFields() {
  const { s, type } = useDays()
  return (
    <div className="mt-4 grid gap-3.5">
      <Field label="Kortnummer" placeholder="BWTF8E962" autoCapitalize="characters" value={s.form.nr ?? ""} onChange={(e) => type("nr", e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <div className="t-field">
          <span>Kort</span>
          <Select
            field
            label="Kort"
            value={s.draftCard.per === 10 ? "5/30" : String(s.draftCard.days)}
            onChange={(x) => type("type", x)}
            options={[
              { value: "30", label: "30 dagar" },
              { value: "90", label: "90 dagar" },
              { value: "365", label: "Ett år" },
              { value: "5/30", label: "5 dagar på 30" },
            ]}
          />
        </div>
        <Field label="Första dag" type="date" value={s.form.from ?? ""} onChange={(e) => type("from", e.target.value)} />
      </div>
      <Field label="Pris för hela kortet, kr" placeholder="Kortets pris" inputMode="numeric" value={s.form.price ?? String(s.draftCard.price || "")} onChange={(e) => type("price", e.target.value)} />
      <CardRoute card={s.draftCard} />
    </div>
  )
}

function Step({ n, title, why, children }: { n: 1 | 2 | 3; title: string; why: string; children: ReactNode }) {
  const { s, v, stepBack } = useDays()
  return (
    <>
      <Head left={<Back onClick={() => stepBack()}>Tillbaka</Back>} right={<Progress step={n} of={3} />} />
      {s.picks.length > 0 && (
        <>
          <Money value={v.sum(s.picks)} />
          <Text className="mt-1.5">
            {resor(s.picks.length)}, räknat på kort för {num(s.draftCard.price || 0)} kr
          </Text>
        </>
      )}
      <div className="mt-6 mb-2">
        <Title size="md">{title}</Title>
      </div>
      <Text>{why}</Text>
      {children}
      <PrototypeNote />
    </>
  )
}

export function EmailScreen() {
  const { s, type } = useDays()
  return (
    <Step n={1} title="Var når vi dig?" why="Vi sparar dina resor, så att du kan fortsätta senare.">
      <div className="mt-4 grid gap-3.5">
        <Field label="Mejl" type="email" autoComplete="email" placeholder="namn@exempel.se" value={s.form.email ?? ""} onChange={(e) => type("email", e.target.value)} />
        {s.codeSent && <Field {...LOGIN_CODE} autoFocus value={s.form.code ?? ""} onChange={(e) => type("code", e.target.value)} />}
      </div>
    </Step>
  )
}

export function WhoScreen() {
  const { s, v, type } = useDays()
  return (
    <Step n={2} title="Vem ska ha pengarna?" why={`${v.payers(s.picks)} betalar till en person, inte till oss. Därför behöver de veta vem du är.`}>
      <div className="mt-4 grid gap-3.5">
        <Field label="Namn" autoComplete="name" placeholder="För- och efternamn" value={s.form.name ?? s.person.name} onChange={(e) => type("name", e.target.value)} />
        <Field label="Personnummer" inputMode="numeric" placeholder="ÅÅÅÅMMDD-NNNN" value={s.form.personalNumber ?? s.person.personalNumber} onChange={(e) => type("personalNumber", e.target.value)} />
        <Field label="Swish" type="tel" autoComplete="tel" placeholder="070-123 45 67" value={s.form.swish ?? s.person.swish} onChange={(e) => type("swish", e.target.value)} />
      </div>
    </Step>
  )
}

export function CardScreen() {
  const { s } = useDays()
  return (
    <Step n={3} title="Sist, ditt Movingo-kort" why="Allt står i Mälardalstrafiks app. Priset avgör hur mycket du får, och första dagen att kortet gällde.">
      <CardFields />
      {s.picks.length > 0 && (
        <Text small className="mt-4">
          När du skickar godkänner du <Link to="/villkor" target="_blank" className="underline">villkoren</Link> och att vi ansöker åt dig.
        </Text>
      )}
    </Step>
  )
}

/* ---- After, and around ---- */

function hoursText(c: Commute, back: 0 | 1) {
  return ([1 - back, back] as (0 | 1)[])
    .flatMap((d) => {
      const h = c.hours[d]
      return h ? [`mot ${d === back ? c.a : c.b} ${h[0]}–${h[1]}`] : []
    })
    .join(", ")
}

export function DoneScreen() {
  const { s, v, openCommute } = useDays()
  if (!s.just) return null
  return (
    <>
      <Head />
      <div className="mt-9 mb-6">
        <Check />
      </div>
      <Title>{num(s.just.kr)} kr är krävda</Title>
      <Text className="mt-2">{v.payers(s.just.ids)} betalar till ditt Swish, oftast inom 2 till 4 veckor.</Text>
      <Heading className="mt-10">Nästa gång räcker ett tryck</Heading>
      <Text className="mt-1.5">
        Vi räknar med att du åker {hoursText(s.commutes[0], v.dirTo(s.commutes[0]))}. Vi kan säga till när ett av de tågen blir sent.
      </Text>
      <TextLink onClick={() => openCommute(0)}>Ändra sträcka eller tider</TextLink>
    </>
  )
}

export function PushScreen() {
  const { s, v, cal, go } = useDays()
  const t = s.live ? v.find(s.live) : null
  if (!t) return null
  return (
    <div className="flex flex-col items-center pt-10">
      <Text>{cal.name(cal.today).toLowerCase()}</Text>
      <p style={{ fontSize: 76, fontWeight: 700, letterSpacing: "-.04em", lineHeight: 1 }}>18:02</p>
      <button className="t-notice mt-11" onClick={() => go("ask")}>
        <span className="t-quiet block">Tågstrul</span>
        <b className="block">
          {t.time} mot {t.to} blev {t.late} min sent
        </b>
        Åkte du med? Då är {v.kr(t)} kr dina.
      </button>
      <Text className="mt-5">Tryck på notisen</Text>
      <div className="mt-24">
        <TextLink onClick={() => go("days")}>Öppna appen utan notis</TextLink>
      </div>
    </div>
  )
}

export function AskScreen() {
  const { s, v, cal } = useDays()
  const t = s.live ? v.find(s.live) : null
  if (!t) return null
  return (
    <>
      <BackTo to="days">Dina dagar</BackTo>
      <Money value={v.kr(t)} />
      <div className="mt-6">
        <Title>
          Åkte du med {t.time} mot {t.to}?
        </Title>
      </div>
      <Text className="mt-2">
        {cal.near(t.day)}. {t.cancelled ? "Tåget blev inställt." : t.arrival ? `Framme ${t.arrival} i stället för ${t.plannedArrival}.` : `${t.late} minuter sent.`}
      </Text>
    </>
  )
}

export function MoneyScreen() {
  const { s, v, cal, set, savePaid, denied, go, pickDay } = useDays()
  const [amount, setAmount] = useState("")
  const got = v.sum(v.paidIds, v.paidKr)
  const newest = (p: string, q: string) => v.find(q).day - v.find(p).day
  const way = v.wayIds.filter((id) => !v.due.includes(id)).sort(newest)
  const done = [...v.paidIds, ...Object.keys(s.denied)].sort(newest)
  const row = (id: string, note: string, onClick: () => void) => {
    const t = v.find(id)
    return <Row key={id} title={cal.name(t.day)} note={`${t.time} mot ${t.to}${note}`} end={<span className="t-row-end">{s.denied[id] ? 0 : num(v.paidKr(t))} kr</span>} onClick={onClick} />
  }
  const sentNote = (id: string) => {
    const t = v.find(id)
    return `, krävt ${t.operator === "malartag" ? "" : `av ${PAYER[t.operator]} `}${s.sent[id] === cal.today ? "idag" : cal.date(s.sent[id])}`
  }
  return (
    <>
      <BackTo to="days">Dina dagar</BackTo>
      <Money value={got} />
      <div className="mt-2 mb-4">
        <Title size="sm">har kommit tillbaka</Title>
      </div>
      {v.cardShare && v.card && (
        <>
          <CardMeter {...v.cardShare} />
          <Text className="mt-2">
            {shareText(v.cardShare.paid)}. Det kostade {num(v.card.price)} kr.
          </Text>
        </>
      )}
      {v.due.length > 0 && (
        <section className="mt-9">
          <Heading>Har {num(v.sum(v.due))} kr kommit?</Heading>
          <Text className="mb-3">{v.due.map((id) => cal.name(v.find(id).day)).join(", ")}. Titta i Swish.</Text>
          {s.edit === "amount" ? (
            <div className="grid gap-3">
              <Field label="Hur mycket kom?" inputMode="numeric" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} />
              <Btn onClick={() => savePaid(amount)}>Spara</Btn>
            </div>
          ) : (
            <>
              <HasItCome />
              <div className="grid grid-cols-2">
                <TextLink
                  center
                  onClick={() => {
                    setAmount(String(v.sum(v.due)))
                    set({ edit: "amount" })
                  }}
                >
                  Annat belopp
                </TextLink>
                <TextLink center onClick={denied}>
                  De sa nej
                </TextLink>
              </div>
            </>
          )}
        </section>
      )}
      {way.length > 0 && (
        <section className="mt-9">
          <Heading>På väg</Heading>
          <Text>Har något redan kommit? Tryck på det.</Text>
          {way.map((id) => row(id, sentNote(id), () => set({ answering: id, edit: null })))}
        </section>
      )}
      {done.length > 0 && (
        <section className="mt-9">
          <Heading>Klart</Heading>
          {done.map((id) =>
            row(id, s.denied[id] ? ", fick nej" : "", () => {
              set({ look: null })
              pickDay(v.find(id).day)
              go("days", true)
            }),
          )}
        </section>
      )}
      {!v.sentIds.length && (
        <section className="mt-9">
          <Heading>Inget krävt än</Heading>
          <Text>När du kräver en resa följer du pengarna här.</Text>
        </section>
      )}
    </>
  )
}

export function ThanksScreen({ gift, custom, onCustom }: { gift: number; custom: string | null; onCustom: (v: string) => void }) {
  const { s, v, gifts } = useDays()
  const got = v.sum(v.paidIds, v.paidKr)
  const since = s.thanks == null ? got : got - s.giftAsked
  const asks = gifts && (s.thanks == null || since >= 200)
  return (
    <>
      {s.thanks == null ? (
        <>
          <BackTo to="profile">Din profil</BackTo>
          <Title>Stötta Tågstrul</Title>
        </>
      ) : (
        <>
          <Head />
          <div className="mt-6 mb-5">
            <Check />
          </div>
          <Title>{num(s.thanks)} kr är hemma</Title>
          {v.cardShare && (
            <div className="mt-4">
              <CardMeter {...v.cardShare} />
              <Text className="mt-2">{shareText(v.cardShare.paid)}.</Text>
            </div>
          )}
        </>
      )}
      {asks && (
        <div className={s.thanks == null ? "mt-2" : "mt-9"}>
          {s.thanks != null && <Heading>Vill du ge 10 %?</Heading>}
          <Text>
            {got
              ? `Tågstrul har hjälpt dig få ${num(got)} kr. Tio procent av ${since < got ? "det senaste" : "det"} är ${num(gift)} kr och hjälper oss betala servrarna.`
              : "En gåva hjälper oss betala servrarna."}{" "}
            Det är helt frivilligt, och appen fungerar likadant ändå.
          </Text>
          {custom != null && (
            <div className="mt-4">
              <Field label="Belopp, kr" inputMode="numeric" value={custom} onChange={(e) => onCustom(e.target.value)} />
            </div>
          )}
        </div>
      )}
    </>
  )
}

const LOOKS: { value: Look; label: string }[] = [
  { value: "auto", label: "Automatiskt" },
  { value: "light", label: "Ljust" },
  { value: "dark", label: "Mörkt" },
]

function LookChoice() {
  const [look, setLook] = useState(savedLook)
  return (
    <>
      <Heading className="mt-9">Utseende</Heading>
      <Row
        title="Ljust eller mörkt"
        note={look === "auto" ? "Som på din enhet" : "Bara på den här enheten"}
        end={
          <Dropdown
            label="Ljust eller mörkt"
            options={LOOKS}
            value={look}
            onChange={(value) => {
              chooseLook(value as Look)
              setLook(value as Look)
            }}
          />
        }
      />
    </>
  )
}

export function ProfileScreen() {
  const { s, v, cal, gifts, set, save, setNotify, go, openCommute, logOut } = useDays()
  const c = v.latestCard
  const fact = (key: "swish" | "name" | "personalNumber", label: string, extra = {}) => {
    const value = s.person[key]
    const secret = key === "personalNumber"
    return (
      <FactRow label={label} value={secret && value ? `${value.replace(/\D/g, "").slice(0, 8)}-••••` : value} raw={secret ? "" : value} editing={s.edit === key} onEdit={() => set({ edit: key })} onSave={save} {...extra} />
    )
  }
  return (
    <>
      <BackTo to="days">Dina dagar</BackTo>
      <Title>{s.person.name || "Din profil"}</Title>
      <Heading className="mt-9">Din pendling</Heading>
      {s.commutes.map((q, i) => {
        const h = hoursText(q, v.dirTo(q)) || "inga tider valda"
        return <Row key={`${q.a}${q.b}`} title={`${q.a} och ${q.b}`} note={h[0].toUpperCase() + h.slice(1)} onClick={() => openCommute(i)} />
      })}
      <TextLink onClick={() => openCommute(null)}>Lägg till en sträcka</TextLink>
      <Heading className="mt-9">Movingo-kort</Heading>
      {c ? (
        <Row title={`${c.a} och ${c.b}`} note={`${cardName(c)}, ${num(c.price)} kr, till och med ${cal.date(c.from + c.days - 1)}`} onClick={() => go("cardDetails")} />
      ) : (
        <Row title="Lägg till ditt kort" note="Behövs först när du kräver pengar" onClick={() => go("card")} />
      )}
      {c?.guessed && <Text small className="mt-1">Priset är vår gissning. Kolla att det stämmer.</Text>}
      <Heading className="mt-9">Pengarna går till</Heading>
      {fact("swish", "Swish", { inputMode: "tel" })}
      {fact("name", "Namn")}
      {fact("personalNumber", "Personnummer", { inputMode: "numeric", placeholder: "ÅÅÅÅMMDD-NNNN" })}
      <Heading className="mt-9">Säg till</Heading>
      <SwitchRow title="När mitt tåg blir sent" note={s.notify ? "Från 20 minuter, på dina vanliga tider" : "Av. Då behöver du titta själv."} on={s.notify} onChange={() => setNotify(!s.notify)} />
      <LookChoice />
      <Heading className="mt-9">Tågstrul</Heading>
      <Row title="Tipsa någon på tåget" note="De kan få lika mycket som du" onClick={() => go("tip")} />
      {gifts && (
        <Row
          title="Stötta Tågstrul"
          note="Gratis att använda, frivilligt att stötta"
          onClick={() => {
            set({ thanks: null })
            go("thanks")
          }}
        />
      )}
      <Row label="Du loggar in med" title={s.person.email} end={<TextLink onClick={() => logOut()}>Logga ut</TextLink>} />
      <p className="flex gap-5">
        {Object.entries({ Om: "/om", Villkor: "/villkor", Integritet: "/integritet" }).map(([label, to]) => (
          <Link key={to} to={to} className="t-link">
            {label}
          </Link>
        ))}
      </p>
    </>
  )
}

export function CommuteScreen() {
  const { s, v, moveCommute, setHours, toggleHours, removeCommute } = useDays()
  if (!s.commute) return null
  const { draft, index, from } = s.commute
  const back = v.dirTo(draft)
  const leg = (dir: 0 | 1, to: string) => {
    const h = draft.hours[dir]
    const { late, caught, ready } = v.caught(draft, dir)
    return (
      <div className="t-leg">
        <div>
          <span className="t-inline">
            <Arrow to={dir === back ? "left" : "right"} /> {to}
          </span>
          {h ? <b>{h[0]}–{h[1]}</b> : <TextLink onClick={() => toggleHours(dir)}>Lägg till tid</TextLink>}
        </div>
        {h && (
          <>
            <HoursSlider value={h} label={`Mot ${to}`} onChange={(x) => setHours(dir, x)} />
            <div className="flex items-center justify-between gap-3">
              <Text small>{!ready ? "Räknar tågen…" : late ? `${caught} av ${late} sena tåg senaste månaden` : "Inga sena tåg senaste månaden"}</Text>
              {draft.hours[(1 - dir) as 0 | 1] && <TextLink onClick={() => toggleHours(dir)}>Ta bort</TextLink>}
            </div>
          </>
        )}
      </div>
    )
  }
  return (
    <>
      <BackTo to={from}>{from === "done" ? "Tillbaka" : from === "days" ? "Dina dagar" : "Din profil"}</BackTo>
      <Title>{index == null ? "Ny sträcka" : "Din pendling"}</Title>
      <Text className="mt-2 mb-5">Ungefär när du åker. Då visar vi de sena tågen på dina tider först.</Text>
      <div className="t-commute">
        <RoutePicker a={draft.a} b={draft.b} stations={STATIONS} common={COMMON_STATIONS} onChange={moveCommute} />
        {v.noTrains(draft) ? (
          <Text className="mt-4">Inga direkttåg här. Välj den del av resan där tåget kan bli sent.</Text>
        ) : (
          <>
            {leg((1 - back) as 0 | 1, draft.b)}
            {leg(back, draft.a)}
          </>
        )}
      </div>
      {index != null && s.commutes.length > 1 && <TextLink onClick={removeCommute}>Ta bort sträckan</TextLink>}
    </>
  )
}

export function CardDetailsScreen() {
  const { s, v, cal, set, save, removeCard } = useDays()
  const c = v.latestCard
  if (!c) return null
  const last = s.cards.length - 1
  const edit = (key: string) => ({ editing: s.edit === key, onEdit: () => set({ edit: key }), onSave: save })
  return (
    <>
      <BackTo to="profile">Din profil</BackTo>
      <Title>Ditt Movingo-kort</Title>
      <Text className="mt-2 mb-5">
        Gäller {cal.date(c.from)} till {cal.date(c.from + c.days - 1)}.
      </Text>
      <FactRow label="Pris för hela kortet" value={`${num(c.price)} kr`} raw={String(c.price)} inputMode="numeric" {...edit("price")} />
      <FactRow label="Första dag" value={cal.date(c.from)} raw={cal.iso(c.from)} type="date" {...edit("from")} />
      <FactRow label="Kortnummer" value={c.number} {...edit("nr")} />
      <CardRoute card={c} saved />
      <Text className="mt-4">En resa som är 60 minuter sen ger {Math.round(perDay(c))} kr.</Text>
      {last > 0 && (
        <>
          <Heading className="mt-9">Tidigare kort</Heading>
          {s.cards.slice(0, -1).map((o, i) => (
            <Row key={o.from} title={`${cardName(o)}, ${num(o.price)} kr`} note={`${cal.date(o.from)} till ${cal.date(o.from + o.days - 1)}`} end={<TextLink onClick={() => removeCard(i)}>Ta bort</TextLink>} />
          ))}
        </>
      )}
      <div className="mt-4">
        <TextLink onClick={() => removeCard(last)}>Ta bort kortet</TextLink>
      </div>
    </>
  )
}

export function NextCardScreen() {
  const { s, v, cal } = useDays()
  const need = s.needDay
  const { a, b } = v.cardRoute(s.draftCard)
  const key = routeKey(a, b)
  /** They have cards, or none, but not for this route. */
  const newRoute = need != null && !v.cardsOn(key).length
  return (
    <>
      <BackTo to={need == null ? "cardDetails" : "days"}>{need == null ? "Ditt kort" : "Dina dagar"}</BackTo>
      {v.cardClaims && <Money value={v.sum(s.picks)} />}
      <div className="mt-5 mb-2">
        <Title size="md">{need == null ? "Ditt nästa kort" : newRoute ? `Ditt kort för ${a} och ${b}` : `Vilket kort hade du ${cal.date(need)}?`}</Title>
      </div>
      <Text>{need == null ? `Det börjar gälla ${cal.date(v.nextCardFrom)}. Priset är samma som sist, ändra om det är nytt.` : newRoute ? `Det behövs för att kräva resor ${cal.date(need)}.` : `${v.cardNote(need, key)} Lägg in det du åkte på då.`}</Text>
      <CardFields />
      <PrototypeNote />
    </>
  )
}

export function TipScreen() {
  const { v, cal } = useDays()
  const t = v.shareable
  return (
    <>
      <BackTo to="profile">Din profil</BackTo>
      <Title>Vem satt på samma tåg?</Title>
      <Text className="mt-2">Har de Movingo kan de få lika mycket som du. Länken säger inget om dig.</Text>
      {t && (
        <div className="t-bubble mt-7 ml-6">
          <b>
            {t.time} mot {t.to} {t.cancelled ? "blev inställt" : `var ${t.late} min sent`} {cal.near(t.day).toLowerCase()}.
          </b>{" "}
          Åkte du också med? Då kan du få {v.kr(t)} kr tillbaka på ditt Movingo-kort.
          <span className="mt-2.5 block font-bold text-primary">tagstrul.se</span>
        </div>
      )}
    </>
  )
}

export function LoginScreen() {
  const { s, type } = useDays()
  return (
    <>
      <BackTo to="days">Tillbaka</BackTo>
      <Title>{s.codeSent ? "Skriv koden" : "Välkommen tillbaka"}</Title>
      <Text className="mt-2 mb-4">{s.codeSent ? "Vi skickade den till din mejl." : "Vi mejlar en kod. Inget lösenord."}</Text>
      {s.codeSent ? (
        <Field key="code" {...LOGIN_CODE} value={s.form.code ?? ""} onChange={(e) => type("code", e.target.value)} />
      ) : (
        <Field key="email" label="Mejl" type="email" autoComplete="email" placeholder="namn@exempel.se" value={s.form.email ?? ""} onChange={(e) => type("email", e.target.value)} />
      )}
      <PrototypeNote />
    </>
  )
}
