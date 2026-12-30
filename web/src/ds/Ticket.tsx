import { useRef, type PointerEvent, type ReactNode } from "react"
import { ArrowLeftRight, ArrowRight, Check, ChevronDown, ChevronsRight } from "lucide-react"
import { RollingKr } from "./RollingKr"
import { tick } from "./touch"

/** "Uppsala C" → "Uppsala" */
const short = (station: string) => station.replace(/ C$/, "")

/**
 * The ticket: what the user is claiming, as one object that follows them from the start page
 * to the payout. It is made of parts with a perforation between them, and holes punched
 * through the paper, so it works on any background.
 */
export function Ticket({ children }: { children: ReactNode }) {
  return <article className="ticket-shared text-foreground">{children}</article>
}

/** One part of a Ticket. */
export function TicketPart({ children, slim }: { children: ReactNode; slim?: boolean }) {
  return <div className={`ticket-part bg-card px-6 ${slim ? "ticket-route py-3" : "py-6"}`}>{children}</div>
}

const TEAR_AT = 110

/**
 * The last part, which tears off sideways: it follows the finger along the perforation, and
 * springs back if let go early. `torn` makes it come off by itself, for the button that does
 * the same thing.
 */
export function TicketStub({ children, torn, onTear }: { children: ReactNode; torn: boolean; onTear: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; at: number; past: boolean } | null>(null)

  const release = (e: PointerEvent, cancelled = false) => {
    const d = drag.current
    if (!d || !ref.current) return
    drag.current = null
    const dx = e.clientX - d.x
    const flick = dx > 40 && dx / (e.timeStamp - d.at) > 0.6
    delete ref.current.dataset.dragging
    ref.current.style.transform = ""
    if (!cancelled && (dx > TEAR_AT || flick)) onTear()
  }

  return (
    <div
      ref={ref}
      className="ticket-part ticket-tear bg-card px-6 py-6 select-none"
      data-torn={torn || undefined}
      onPointerDown={(e) => {
        if (torn) return
        drag.current = { x: e.clientX, at: e.timeStamp, past: false }
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.dataset.dragging = ""
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const raw = e.clientX - d.x
        // The wrong way it only gives a little.
        const dx = raw > 0 ? raw : raw / 8
        e.currentTarget.style.transform = `translate(${dx}px, ${Math.max(0, dx) * 0.06}px) rotate(${dx * 0.03}deg)`
        if (dx > TEAR_AT !== d.past) {
          d.past = dx > TEAR_AT
          tick()
        }
      }}
      onPointerUp={(e) => release(e)}
      onPointerCancel={(e) => release(e, true)}
    >
      <div className="ticket-nudge flex items-center justify-between gap-3">
        {children}
        <ChevronsRight className="size-6 shrink-0 text-primary/50" strokeWidth={2.5} aria-hidden />
      </div>
    </div>
  )
}

/**
 * Where the ticket goes. With `onPick` each station opens a picker and the round button turns
 * the trip around; without, it's a printed fact.
 */
export function TicketRoute({ from, to, onPick, onSwap }: { from: string; to: string; onPick?: (end: "from" | "to") => void; onSwap?: () => void }) {
  if (!onPick) {
    return (
      <p className="flex items-center gap-2 text-body font-bold">
        {short(from)}
        <ArrowRight className="size-4 text-primary" strokeWidth={3} aria-label="till" />
        {short(to)}
      </p>
    )
  }
  return (
    <div className="flex items-center justify-between gap-2">
      <Station label="Från" name={short(from)} onClick={() => onPick("from")} />
      {onSwap && (
        <button
          type="button"
          onClick={onSwap}
          aria-label="Byt håll"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary transition-[rotate,scale] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ArrowLeftRight className="size-5" strokeWidth={2.5} />
        </button>
      )}
      <Station label="Till" name={short(to)} onClick={() => onPick("to")} end />
    </div>
  )
}

function Station({ label, name, onClick, end }: { label: string; name: string; onClick: () => void; end?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`min-w-0 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${end ? "text-right" : "text-left"}`}>
      <span className={`flex items-center gap-1 text-body text-muted-foreground ${end ? "justify-end" : ""}`}>
        {label}
        <ChevronDown className="size-4" strokeWidth={2.5} aria-hidden />
      </span>
      <span key={name} className="animate-fade-in block text-lead">{name}</span>
    </button>
  )
}

/**
 * What happened on the route: its worst train by name, and how many more. `times` and
 * `others` are counts of trains 20+ min late or cancelled, over the last 30 days.
 */
export function TicketTrouble({ time, times, others }: { time: string; times: number; others: number }) {
  return (
    <div key={time} className="animate-fade-in">
      <p className="text-display tabular-nums">{time}</p>
      <p className="mt-2 text-lead">
        strulade{times > 1 && " igen"}
        {others > 0 && `, och ${others} tåg till`}
      </p>
      <p className="mt-1 text-body text-muted-foreground">I rusningen, senaste 30 dagarna</p>
    </div>
  )
}

/** The ticket's middle when there's no late train to show: what's so, and what to do about it. */
export function TicketNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="animate-fade-in">
      <p className="text-title">{title}</p>
      <p className="mt-2 text-body text-muted-foreground">{children}</p>
    </div>
  )
}

/** One end of the trip: every station in big rows, the current one ticked. Goes in a Sheet. */
export function StationList({ stations, current, onPick, hint }: { stations: string[]; current: string; onPick: (station: string) => void; hint?: (station: string) => string | undefined }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
      {stations.map((s) => {
        const note = hint?.(s)
        return (
          <li key={s}>
            <button
              type="button"
              aria-current={s === current}
              onClick={() => onPick(s)}
              className="flex min-h-16 w-full items-center gap-3 px-5 py-2 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted focus-visible:outline-none"
            >
              <span className="flex-1 text-lead">{short(s)}</span>
              {note && <span className="text-body text-muted-foreground">{note}</span>}
              {s === current && <Check className="size-6 text-primary" strokeWidth={3} aria-hidden />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * The money on a ticket. A range while we know neither the trains nor the card, "ca" when we
 * know the trains, and exact once the card's price is in. A changed amount counts there.
 */
export function TicketAmount({ range, kr, approx, note, big }: { range?: [number, number]; kr?: number; approx?: boolean; note: ReactNode; big?: boolean }) {
  return (
    <div>
      <p className={`whitespace-nowrap text-primary tabular-nums ${big ? "text-display" : "text-title"}`}>
        {range ? (
          <span className="animate-fade-in block">
            {range[0]}–{range[1]} kr
          </span>
        ) : (
          <RollingKr kr={kr ?? 0} approx={approx} />
        )}
      </p>
      <p className="mt-1 text-body text-muted-foreground">{note}</p>
    </div>
  )
}
