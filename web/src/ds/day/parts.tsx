import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, type UIEvent } from "react"
import { Link } from "react-router"
import { Logo } from "@/components/Logo"
import clsx from "clsx"
import { StatusIcon, UsualIcon, type Status } from "./icons"
import { FaintTrain } from "./train"
import { useCount } from "./use-count"
import "./day.css"

const sv = (n: number) => n.toLocaleString("sv-SE")

/* ---- Type ---- */

/** The amount at stake, first on every screen that asks for something. */
export function Money({ value }: { value: number }) {
  return <p className="t-money">{sv(useCount(value))} kr</p>
}

export function Title({ children, size = "lg", as: As = "h1" }: { children: ReactNode; size?: "lg" | "md" | "day" | "sm"; as?: "h1" | "h2" }) {
  return (
    <As className="t-title" data-size={size}>
      {children}
    </As>
  )
}

export function Heading({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={clsx("t-heading", className)}>{children}</h2>
}

export function Text({ children, small, className }: { children: ReactNode; small?: boolean; className?: string }) {
  return <p className={clsx("t-quiet", small ? "t-small" : "t-body", className)}>{children}</p>
}

/** Struck through: this is not what happened. */
export function Struck({ children }: { children: ReactNode }) {
  return <s className="t-struck">{children}</s>
}

/** The delay. Always the warm colour, heavier at 40 and 60 minutes. */
export function Late({ minutes, children }: { minutes: number; children: ReactNode }) {
  return (
    <b className="t-late" data-weight={minutes >= 60 ? 3 : minutes >= 40 ? 2 : 1}>
      {children}
    </b>
  )
}

const ARROWS = {
  right: "M4 12h16M13 5l7 7-7 7",
  left: "M20 12H4M11 5l-7 7 7 7",
  both: "M4 8.5h15M15 4.5l4 4-4 4M20 15.5H5M9 11.5l-4 4 4 4",
}

/** Right is towards the second station in the route picker, left towards the first. */
export function Arrow({ to }: { to: keyof typeof ARROWS }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ARROWS[to]} />
    </svg>
  )
}

/* ---- Frame ---- */

function scrollerOf(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p
  return null
}

/** One screen: its content, and what sits at the bottom. `name` changes when the screen does, which slides it in. */
export function DayScreen({ name, back, wide, train, foot, toast, problem, children }: { name: string; back?: boolean; wide?: boolean; /** A faint train in the corner, for screens with little on them. */ train?: boolean; foot?: ReactNode; toast?: ReactNode; problem?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useRef(name)
  useLayoutEffect(() => {
    if (shown.current === name) return
    shown.current = name
    const box = scrollerOf(ref.current)
    if (box) box.scrollTop = 0
    else window.scrollTo(0, 0)
  }, [name])
  return (
    <div ref={ref} className="t-frame min-h-svh">
      <div className="t-screen" data-wide={wide || undefined} style={{ flex: train ? "none" : 1, minHeight: train ? 0 : undefined }}>
        <main key={name} className="t-view t-slide" data-back={!!back}>
          {children}
        </main>
      </div>
      {train && (
        <div className="t-corner">
          <div>
            <FaintTrain />
          </div>
        </div>
      )}
      <div className="t-foot">
        <div className="t-foot-in" role="status">
          {toast}
        </div>
        {problem && (
          <div className="t-foot-in" role="alert">
            <div className="t-problem">{problem}</div>
          </div>
        )}
        {foot && (
          <div className="t-foot-bar">
            <div className="t-foot-in">{foot}</div>
          </div>
        )}
      </div>
    </div>
  )
}

/** The top of a screen. The app's own first screen has the logo and a line under it, as its frame. */
export function Head({ left = <Logo />, right, frame }: { left?: ReactNode; right?: ReactNode; frame?: boolean }) {
  return (
    <header className="t-head" data-frame={frame || undefined}>
      {left}
      {right}
    </header>
  )
}

export function Back({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick}>‹ {children}</button>
}

export function Avatar({ initials, onClick }: { initials: string; onClick: () => void }) {
  return (
    <button className="t-avatar" onClick={onClick} aria-label="Din profil">
      {initials || (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20c1.2-4 4-5.5 7.5-5.5s6.3 1.5 7.5 5.5" />
        </svg>
      )}
    </button>
  )
}

/** What's picked so far, and the one thing to do with it. */
export function SumBar({ kr, note, action, busy, onAction }: { kr: number; note: string; action: string; busy?: boolean; onAction: () => void }) {
  const shown = useCount(kr)
  return (
    <div className="t-bar">
      <div className="t-bar-sum">
        <b>{sv(shown)} kr</b>
        <span className="t-quiet t-small">{note}</span>
      </div>
      <Btn busy={busy} onClick={onAction}>{action}</Btn>
    </div>
  )
}

export function DayToast({ children, onUndo }: { children: ReactNode; onUndo?: () => void }) {
  return (
    <div className="t-toast">
      <span>{children}</span>
      {onUndo && <button onClick={onUndo}>Ångra</button>}
    </div>
  )
}

/* ---- Buttons ---- */

export function Btn({ children, onClick, to, tone = "main", size, busy }: { children: ReactNode; onClick?: () => void; /** Leads to another page. */ to?: string; tone?: "main" | "quiet"; size?: "sm"; busy?: boolean }) {
  if (to)
    return (
      <Link className="t-btn" data-tone={tone} data-size={size} to={to}>
        {children}
      </Link>
    )
  return (
    <button className="t-btn" data-tone={tone} data-size={size} aria-busy={busy || undefined} disabled={busy} onClick={onClick}>
      {children}
    </button>
  )
}

export function TextLink({ children, onClick, center }: { children: ReactNode; onClick: () => void; center?: boolean }) {
  return (
    <button className="t-link" data-center={center || undefined} onClick={onClick}>
      {children}
    </button>
  )
}

/* ---- Route ---- */

export interface Option {
  value: string
  label: string
}

export function Select({ value, options, label, onChange, field }: { value: string; options: Option[]; label: string; onChange: (v: string) => void; field?: boolean }) {
  return (
    <label className="t-select" data-field={field || undefined}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

/* ---- Days ---- */

export interface DayCell {
  i: number
  date: number
  /** Full date, for screen readers. */
  name: string
  future?: boolean
  /** none: nothing late. open: money to claim. gone: late, but too old to claim. The rest: how far it has come. */
  tone: "none" | "open" | "locked" | "gone" | "picked" | Exclude<Status, "other">
  text?: string
}

const TONE_NAMES = { open: "Att kräva", sent: "Krävd", paid: "Betald", denied: "Fick nej" } as const
const WEEKDAYS = ["mån", "tis", "ons", "tor", "fre", "lör", "sön"]

function Day({ day, weekday, selected, onPick }: { day: DayCell; weekday?: string; selected: boolean; onPick: (i: number) => void }) {
  return (
    <button className="t-day" data-tone={day.tone} disabled={day.future} aria-current={selected ? "date" : undefined} aria-label={[day.name, day.tone in TONE_NAMES && TONE_NAMES[day.tone as keyof typeof TONE_NAMES], day.text].filter(Boolean).join(", ")} onClick={() => onPick(day.i)}>
      {weekday && <em>{weekday}</em>}
      <b>{day.date}</b>
      {day.text ? <span>{day.text}</span> : (day.tone === "sent" || day.tone === "paid" || day.tone === "denied") && <StatusIcon status={day.tone} />}
    </button>
  )
}

export interface MonthCells {
  key: string
  /** Empty places before the 1st. */
  offset: number
  days: DayCell[]
}

/** The browser's own sideways scroll, one page at a time. It follows the finger and can be caught, and `at` says which page to rest on. */
function usePages(at: number, onPage: (n: number) => void) {
  const box = useRef<HTMLDivElement>(null)
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    if (Math.abs(el.scrollLeft - at * el.clientWidth) > el.clientWidth / 2) el.scrollLeft = at * el.clientWidth
    // Turning the phone or resizing the window changes the page's width: stay on the same page.
    let width = el.clientWidth
    const resized = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      clearTimeout(settle.current)
      el.scrollLeft = at * width
    })
    resized.observe(el)
    return () => resized.disconnect()
  }, [at])
  useEffect(() => () => clearTimeout(settle.current), [])
  return {
    box,
    onScroll: (e: UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget
      clearTimeout(settle.current)
      settle.current = setTimeout(() => onPage(Math.round(el.scrollLeft / el.clientWidth)), 90)
    },
    slide: (n: number) => box.current?.scrollTo({ left: (at + n) * box.current.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }),
  }
}

/** Months side by side, under what they are about: which month, and which route. A day is picked by a tap, never by scrolling past it. */
export function MonthStrip({ months, at, title, about, selected, onPick, onMonth }: { months: MonthCells[]; at: number; title: string; about?: ReactNode; selected: number; onPick: (i: number) => void; onMonth: (n: number) => void }) {
  const { box, onScroll, slide } = usePages(at, onMonth)
  const rows = Math.ceil((months[at].offset + months[at].days.length) / 7)
  return (
    <div>
      <div className="t-about">
        <Turn to="left" label="Månaden före" disabled={at === 0} onClick={() => slide(-1)} />
        <div>
          <Title size="day" as={about ? "h1" : "h2"}>{title}</Title>
          {about}
        </div>
        <Turn to="right" label="Månaden efter" disabled={at === months.length - 1} onClick={() => slide(1)} />
      </div>
      <div ref={box} className="t-strip t-months" style={{ "--rows": rows } as CSSProperties} onScroll={onScroll}>
        {months.map((m, n) => (
          <div key={m.key} className="t-month" inert={n !== at}>
            <MonthGrid offset={m.offset} days={m.days} selected={selected} onPick={onPick} />
          </div>
        ))}
      </div>
    </div>
  )
}

function Turn({ to, label, disabled, onClick }: { to: "left" | "right"; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button className="t-turn" data-to={to} aria-label={label} disabled={disabled} onClick={onClick}>
      <i className="t-chevron" />
    </button>
  )
}

function MonthGrid({ offset, days, selected, onPick }: { offset: number; days: DayCell[]; selected: number; onPick: (i: number) => void }) {
  const place = days.findIndex((d) => d.i === selected) + offset
  return (
    <>
      {WEEKDAYS.map((d) => (
        <i key={d}>{d}</i>
      ))}
      {offset > 0 && <span style={{ gridColumn: `span ${offset}` }} />}
      {days.map((d) => (
        <Day key={d.i} day={d} selected={d.i === selected} onPick={onPick} />
      ))}
      {place >= offset && <div className="t-ring" style={{ "--col": place % 7, "--row": Math.floor(place / 7) } as CSSProperties} />}
    </>
  )
}

/** The whole month as one grid of weeks, for a calendar that doesn't turn. */
export function WeeksGrid({ days, selected, onPick }: { days: DayCell[]; selected: number; onPick: (i: number) => void }) {
  return (
    <div className="t-month">
      <MonthGrid offset={0} days={days} selected={selected} onPick={onPick} />
    </div>
  )
}

/** One week at a time, for someone new. Swiping is the browser's own scroll, so it follows the finger and can be caught. */
export function WeekStrip({ days, selected, title, onPick, onWeek }: { days: DayCell[]; selected: number; title: string; onPick: (i: number) => void; onWeek: (w: number) => void }) {
  const weeks = days.length / 7
  const week = Math.floor(selected / 7)
  const { box, onScroll, slide } = usePages(week, onWeek)
  return (
    <div>
      <div className="flex items-center justify-between">
        <button className="t-round" aria-label="Veckan före" disabled={week === 0} onClick={() => slide(-1)}>
          <span className="t-chevron" style={{ transform: "rotate(-135deg)", margin: "0 0 0 4px", borderColor: "currentColor" }} />
        </button>
        <h2 className="t-heading">{title}</h2>
        <button className="t-round" aria-label="Veckan efter" disabled={week === weeks - 1} onClick={() => slide(1)}>
          <span className="t-chevron" style={{ borderColor: "currentColor" }} />
        </button>
      </div>
      <div
        ref={box}
        className="t-strip"
        onScroll={onScroll}
      >
        {Array.from({ length: weeks }, (_, w) => (
          <div key={w} className="t-week">
            {days.slice(w * 7, w * 7 + 7).map((d, i) => (
              <Day key={d.i} day={d} weekday={WEEKDAYS[i]} selected={d.i === selected} onPick={onPick} />
            ))}
            {w === week && <div className="t-ring" style={{ "--col": selected % 7 } as CSSProperties} />}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---- Trains ---- */

/** Heads a direction: an arrow and where it goes. */
export function Direction({ to, children }: { to: "left" | "right"; children: ReactNode }) {
  return (
    <h3 className="t-direction">
      <Arrow to={to} />
      {children}
    </h3>
  )
}

export interface TrainRowProps {
  time: string
  /** Which way it goes, as in the route picker. */
  to?: "left" | "right"
  toName?: string
  /** Inside the hours they usually travel. */
  usual?: boolean
  /** Minutes late when you got there. */
  delay: number
  cancelled?: boolean
  plannedArrival?: string
  arrival?: string
  /** The next train that ran, for a cancelled one. */
  next?: string
  /** Someone's own answer, for a cancelled one. */
  atLeast?: number
  /** open: can be claimed. past: already claimed. gone: can't be claimed. waiting: can't be claimed until it has arrived. quiet: no money in it. */
  tone?: "open" | "past" | "gone" | "waiting" | "quiet"
  /** Not there yet, so `delay` is so far. */
  waiting?: boolean
  kr?: number
  picked?: boolean
  status?: Exclude<Status, "other">
  /** Unfolds under the row. */
  open?: boolean
  onClick?: () => void
  children?: ReactNode
}

export function TrainRow({ time, to, toName, usual, delay, cancelled, plannedArrival, arrival, next, atLeast, waiting, tone = "open", kr = 0, picked, status, open, onClick, children }: TrainRowProps) {
  const quiet = tone === "quiet"
  const item = useRef<HTMLDivElement>(null)
  /** What unfolds may end up behind the bar at the bottom. */
  const tap = () => {
    onClick?.()
    if (!open) setTimeout(() => item.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 300)
  }
  const row = (
    <>
      {to && (
        <span className="t-train-to" role="img" aria-label={`mot ${toName}`}>
          <Arrow to={to} />
        </span>
      )}
      <span className="t-train-time">{cancelled ? <Struck>{time}</Struck> : time}</span>
      <span className="t-train-what">
        {quiet ? (
          cancelled ? "Inställt" : delay ? `${delay} min sent${waiting ? " hittills" : ""}` : waiting ? "Inte framme än" : "I tid"
        ) : (
          <>
            <Late minutes={delay}>{cancelled ? "Inställt" : `${delay} min sent`}</Late>
            {!cancelled ? (
              <>
                <Struck>{plannedArrival}</Struck> {waiting ? "inte framme än" : <em>{arrival}</em>}
              </>
            ) : atLeast ? (
              `minst ${atLeast} min senare`
            ) : next ? (
              <>
                nästa <em>{next}</em>
              </>
            ) : (
              "inget mer tåg"
            )}
          </>
        )}
      </span>
      {tone === "open" && (
        <span className="t-pill">
          {picked ? "✓ " : ""}
          {sv(kr)} kr
        </span>
      )}
      {quiet && usual && (
        <span className="t-train-usual" role="img" aria-label="På dina tider">
          <UsualIcon />
        </span>
      )}
      {(tone === "gone" || tone === "waiting") && <span className="t-train-status">{sv(kr)} kr</span>}
      {tone === "past" && status && (
        <span className="t-train-status">
          <span className="t-inline">
            <StatusIcon status={status} /> {{ sent: "Krävd", paid: "Betald", denied: "Fick nej" }[status]}
          </span>
          <br />
          {sv(kr)} kr
        </span>
      )}
    </>
  )
  return (
    <div ref={item} className="t-train-item">
      {onClick && !quiet ? (
        <button className="t-train" data-tone={tone} aria-pressed={tone === "open" ? !!picked : undefined} aria-expanded={!!open} onClick={tap}>
          {row}
        </button>
      ) : (
        <div className="t-train" data-tone={tone}>
          {row}
        </div>
      )}
      {children && (
        <div className="t-fold" data-open={!!open} inert={!open}>
          <div>{children}</div>
        </div>
      )}
    </div>
  )
}

/** Why the train was late, which one it was, and the odd thing to do about it. */
export function TrainInfo({ reason, children, checks, action }: { reason: string; children: ReactNode; checks?: ReactNode; action?: ReactNode }) {
  return (
    <>
      <div className="t-info">
        <p>
          <b>{reason}</b>
          {children}
        </p>
        {action}
      </div>
      {checks}
    </>
  )
}

/** What we've checked before something can be claimed. `ok` is null for what we can't know yet. */
export function Checks({ items }: { items: { id: string; ok: boolean | null; text: string }[] }) {
  return (
    <ul className="t-checks" aria-label="Det här har vi kollat">
      {items.map((c) => (
        <li key={c.id} data-ok={c.ok ?? undefined}>
          <StatusIcon status={c.ok ? "paid" : c.ok === false ? "denied" : "other"} />
          {c.text}
        </li>
      ))}
    </ul>
  )
}

export function Choices({ options, value, onChange }: { options: { value: number; label: string; note: string }[]; value: number; onChange: (v: number) => void }) {
  return (
    <div className="t-choices">
      {options.map((o) => (
        <button key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
          <span>{o.note}</span>
        </button>
      ))}
    </div>
  )
}

/* ---- Rows and fields ---- */

export function Row({ title, label, note, end, onClick, to }: { /** Leads to another page. */ to?: string; title: ReactNode; /** Above the title, for a saved fact. */ label?: string; note?: ReactNode; end?: ReactNode; onClick?: () => void }) {
  const inner = (
    <>
      <div>
        {label && <span>{label}</span>}
        <b>{title}</b>
        {note && <span>{note}</span>}
      </div>
      {end ?? ((onClick || to) && <i className="t-chevron" />)}
    </>
  )
  if (to)
    return (
      <Link className="t-row" to={to}>
        {inner}
      </Link>
    )
  return onClick ? (
    <button className="t-row" onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className="t-row">{inner}</div>
  )
}

export function SwitchRow({ title, note, on, onChange }: { title: ReactNode; note?: ReactNode; on: boolean; onChange: () => void }) {
  return (
    <button className="t-row" role="switch" aria-checked={on} onClick={onChange}>
      <div>
        <b>{title}</b>
        {note && <span>{note}</span>}
      </div>
      <i className="t-switch" />
    </button>
  )
}

/** A saved fact. Ändra turns the value into a field in the same place. */
export function FactRow({ label, value, editing, raw, onEdit, onSave, ...input }: { label: string; value: string; editing: boolean; raw?: string; onEdit: () => void; onSave: (v: string) => void } & Pick<InputHTMLAttributes<HTMLInputElement>, "type" | "inputMode" | "placeholder">) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!editing) return
    ref.current?.focus()
    ref.current?.select()
  }, [editing])
  if (!editing)
    return (
      <div className="t-row">
        <div>
          <span>{label}</span>
          <b>{value || "Saknas"}</b>
        </div>
        <TextLink onClick={onEdit}>{value ? "Ändra" : "Lägg till"}</TextLink>
      </div>
    )
  const save = () => onSave(ref.current?.value ?? "")
  return (
    <div className="t-row">
      <div>
        <span>{label}</span>
        <input ref={ref} aria-label={label} defaultValue={raw ?? value} autoComplete="off" onKeyDown={(e) => e.key === "Enter" && save()} {...input} />
      </div>
      <TextLink onClick={save}>Klar</TextLink>
    </div>
  )
}

export function Field({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <label className="t-field" htmlFor={id}>
      <span>{label}</span>
      <input id={id} autoComplete="off" {...input} />
    </label>
  )
}

/** Several lines of the person's own words. */
export function TextField({ label, ...input }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <label className="t-field" htmlFor={id}>
      <span>{label}</span>
      <textarea id={id} rows={4} {...input} />
    </label>
  )
}

export function Segments({ options, value, onChange }: { options: { value: string; label: ReactNode }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="t-segments">
      {options.map((o) => (
        <button key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---- Small things ---- */

export function Progress({ step, of }: { step: number; of: number }) {
  return (
    <div className="t-progress" role="img" aria-label={`Steg ${step} av ${of}`}>
      {Array.from({ length: of }, (_, i) => (
        <i key={i} data-on={i < step} />
      ))}
    </div>
  )
}

/** How much has come back, of the card or of a month. What's on its way is the paler part. */
export function CardMeter({ paid, way }: { paid: number; way: number }) {
  const pct = (n: number) => `${Math.min(100, n * 100)}%`
  return (
    <div className="t-meter" role="img" aria-label={`${Math.round(paid * 100)} % har kommit`}>
      <i data-way style={{ width: pct(paid + way) }} />
      <i style={{ width: pct(paid) }} />
    </div>
  )
}

/** A month's money: what has come, what's on its way, and the rest is left to claim. The icons are the ones in the month. */
export function MonthMoney({ paid, way, left, onClick }: { paid: number; way: number; left: number; onClick: () => void }) {
  const all = paid + way + left || 1
  return (
    <button className="t-month-money" onClick={onClick}>
      <CardMeter paid={paid / all} way={way / all} />
      <span className="t-keys">
        <span>
          <StatusIcon status="paid" /> <b>{sv(paid)} kr</b> tillbaka
        </span>
        {way > 0 && (
          <span>
            <StatusIcon status="sent" /> <b>{sv(way)} kr</b> på väg
          </span>
        )}
      </span>
    </button>
  )
}

export function Check() {
  return (
    <div className="t-check">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 13l5 5 9-11" />
      </svg>
    </div>
  )
}

export function Faq({ question, children }: { question: string; children: ReactNode }) {
  return (
    <details className="t-faq">
      <summary>{question}</summary>
      <div>{children}</div>
    </details>
  )
}
