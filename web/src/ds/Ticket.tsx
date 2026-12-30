import type { ReactNode } from "react"
import { ArrowLeftRight, ArrowRight, ChevronDown } from "lucide-react"

/** "Uppsala C" → "Uppsala" */
const short = (station: string) => station.replace(/ C$/, "")

/**
 * The ticket: what the user is claiming, as one object that follows them from the start page
 * to the payout. It is made of parts with a perforation between them, and holes punched
 * through the paper, so it works on any background.
 */
export function Ticket({ children }: { children: ReactNode }) {
  return <article className="text-foreground drop-shadow-[0_10px_18px_rgb(0_0_0/0.18)]">{children}</article>
}

/** One part of a Ticket. Parts are torn apart by the perforation between them. */
export function TicketPart({ children, collapses }: { children: ReactNode; collapses?: boolean }) {
  const part = <div className="ticket-part bg-card px-6 py-5">{children}</div>
  if (!collapses) return part
  return (
    <div className="ticket-collapse">
      <div>{part}</div>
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
      <p className="flex items-center gap-2 text-lead">
        {short(from)}
        <ArrowRight className="size-5 text-primary" strokeWidth={3} aria-label="till" />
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
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary transition-transform active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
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
      <span className="block text-lead">{name}</span>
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
      <p className="mt-1 text-title">{times > 1 ? "strulade igen." : "strulade."}</p>
      <p className="mt-3 text-lead text-muted-foreground">
        {others > 0 && <span className="block">Och {others} tåg till i rusningen.</span>}
        Senaste 30 dagarna.
      </p>
    </div>
  )
}

/**
 * The money on a ticket. A range while we know neither the trains nor the card, "ca" when we
 * know the trains, and exact once the card's price is in.
 */
export function TicketAmount({ amount, note, big }: { amount: string; note: ReactNode; big?: boolean }) {
  return (
    <div aria-live="polite" className="ticket-amount">
      <p key={amount} className={`animate-fade-in whitespace-nowrap text-primary tabular-nums ${big ? "text-display" : "text-title"}`}>
        {amount}
      </p>
      <p className="mt-1.5 text-body text-muted-foreground">{note}</p>
    </div>
  )
}
