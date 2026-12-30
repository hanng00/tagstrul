import { useRef, type ReactNode } from "react"
import { ArrowLeftRight, ArrowRight, Check, ChevronDown } from "lucide-react"
import { DropdownMenu } from "radix-ui"
import { cn } from "@/lib/utils"
import { RollingKr } from "./RollingKr"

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

/** Where the ticket goes, as a printed fact, with roughly when if given. */
export function TicketRoute({ from, to, when }: { from: string; to: string; when?: string }) {
  return (
    <p className="flex items-center gap-2 text-body font-bold">
      {short(from)}
      <ArrowRight className="size-4 text-primary" strokeWidth={3} aria-label="till" />
      {short(to)}
      {when && <span className="ml-auto font-medium text-muted-foreground tabular-nums">{when}</span>}
    </p>
  )
}

export interface TicketOption {
  value: string
  label: string
  /** A quiet word on the right: "Byt håll", "Med byte". */
  hint?: string
}

/**
 * Something printed on the ticket that can be changed: tap it and a small list opens right
 * there, with the rest of the ticket still in view.
 */
export function TicketSelect({
  label,
  value,
  options,
  onChange,
  align = "start",
}: {
  label: string
  value: string
  options: TicketOption[]
  onChange: (value: string) => void
  align?: "start" | "end"
}) {
  const current = options.find((o) => o.value === value)
  const listRef = useRef<HTMLDivElement>(null)
  return (
    <DropdownMenu.Root onOpenChange={(open) => open && requestAnimationFrame(() => listRef.current?.querySelector("[data-state=checked]")?.scrollIntoView({ block: "center" }))}>
      <DropdownMenu.Trigger
        className={cn(
          "group min-w-0 rounded-lg transition-[scale] duration-200 active:scale-[0.97] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          align === "end" ? "text-right" : "text-left"
        )}
      >
        <span className={cn("flex items-center gap-1 text-body text-muted-foreground", align === "end" && "justify-end")}>
          {label}
          <ChevronDown className="size-4 shrink-0 transition-[rotate] duration-300 group-data-[state=open]:rotate-180" strokeWidth={2.5} aria-hidden />
        </span>
        <span key={value} className="animate-fade-in block text-lead whitespace-nowrap">
          {current?.label ?? value}
        </span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          ref={listRef}
          align={align}
          sideOffset={8}
          collisionPadding={16}
          className="ticket-select z-50 max-h-72 min-w-52 overflow-y-auto overscroll-contain rounded-3xl bg-popover p-2 text-popover-foreground shadow-[0_12px_40px_rgb(0_0_0/0.28)]"
        >
          <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
            {options.map((o) => (
              <DropdownMenu.RadioItem
                key={o.value}
                value={o.value}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-4 text-body font-semibold tabular-nums outline-none select-none data-highlighted:bg-muted data-[state=checked]:text-primary"
              >
                <span className="flex-1">{o.label}</span>
                {o.hint && <span className="font-medium text-muted-foreground">{o.hint}</span>}
                <DropdownMenu.ItemIndicator>
                  <Check className="size-5" strokeWidth={3} />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

/** Turns the trip around. Sits between the two stations. */
export function SwapButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Byt håll"
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary transition-[scale] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <ArrowLeftRight className="size-5" strokeWidth={2.5} />
    </button>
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
