import type { ReactNode } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

/** A heading above a group of cards on a screen, with an optional link on the right. */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3 px-1">
      <h2 className="text-lg font-bold tracking-tight">{children}</h2>
      {action && <span className="text-[15px] font-semibold text-primary">{action}</span>}
    </div>
  )
}

/** Two or three options in a row, the same control as Resor/Statistik on a commute. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <div
      className={cn("grid rounded-xl bg-muted p-1 text-[15px] font-semibold", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      role="tablist"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("rounded-lg py-1.5 transition-colors", value === o.value ? "bg-background shadow-sm" : "text-muted-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** → for the way in, ← for the way home, so a list of departures reads at a glance. */
export function DirectionArrow({ direction, className }: { direction: "out" | "back"; className?: string }) {
  const Icon = direction === "out" ? ArrowRight : ArrowLeft
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary",
        className
      )}
      aria-label={direction === "out" ? "Dit" : "Hem"}
    >
      <Icon className="size-4" strokeWidth={2.5} />
    </span>
  )
}

/** The main action, in the thumb zone above the tab bar. */
export function StickyAction({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 mt-auto bg-gradient-to-t from-background from-70% to-transparent app-padding pt-6 pb-3">
      {children}
      {note && <p className="mt-2 text-center text-[13px] text-muted-foreground">{note}</p>}
    </div>
  )
}

export const primaryButton =
  "flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-[17px] font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 active:scale-[0.99] disabled:opacity-50"
export const secondaryButton =
  "flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card text-[17px] font-semibold transition-colors hover:bg-muted"
export const quietButton =
  "flex h-11 w-full items-center justify-center rounded-xl text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground"

export function BackHeader({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 flex items-center gap-2 bg-background/80 app-padding pt-6 pb-3 backdrop-blur-xl">
      <button
        onClick={onBack}
        aria-label="Tillbaka"
        className="-ml-2 flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ArrowLeft className="size-5" />
      </button>
      <h1 className="flex-1 text-xl font-extrabold tracking-tight">{title}</h1>
      {right}
    </header>
  )
}
