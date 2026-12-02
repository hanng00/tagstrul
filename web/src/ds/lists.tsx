import { useState, type ReactNode } from "react"
import { Link } from "react-router"
import { ChevronDown, ChevronRight } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { EditingCtx } from "./edit-context"

/** A white card of rows with hairlines between them. Everything listed on a screen sits in one. */
export function ListCard({ children }: { children: ReactNode }) {
  const [editing, setEditing] = useState<string | null>(null)
  return (
    <EditingCtx.Provider value={{ editing, setEditing }}>
      <div className="animate-fade-up divide-y divide-border overflow-hidden rounded-2xl bg-card">{children}</div>
    </EditingCtx.Provider>
  )
}

/** The round thing at the start of a row: an arrow, an icon, a time. */
export function Leading({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "muted" | "outline" | "plain" }) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full",
        tone === "soft" && "bg-primary-soft text-primary",
        tone === "muted" && "bg-muted text-muted-foreground",
        tone === "outline" && "border border-dashed border-primary/40 text-primary",
        tone === "plain" && "w-auto min-w-9 justify-start text-base font-bold tabular-nums"
      )}
    >
      {children}
    </span>
  )
}

/**
 * One row: leading, title (with an optional badge), subtitle, trailing value, and a chevron
 * when it goes somewhere. `to` makes it a link, `onClick` a button, neither plain text.
 */
export function ListRow({
  leading,
  title,
  badge,
  subtitle,
  trailing,
  to,
  onClick,
  accent,
  dimmed,
  children,
}: {
  leading?: ReactNode
  title: ReactNode
  badge?: ReactNode
  subtitle?: ReactNode
  trailing?: ReactNode
  to?: string
  onClick?: () => void
  /** Title in the primary colour, for "add" rows. */
  accent?: boolean
  /** Muted, for things that are off (a paused departure). */
  dimmed?: boolean
  /** Under the text, full width: a meter, a note. */
  children?: ReactNode
}) {
  const go = Boolean(to || onClick)
  const body = (
    <>
      <span className="flex items-center gap-3">
        {leading}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span
              className={cn(
                "truncate text-[15px] font-semibold",
                accent && "text-primary",
                dimmed && "text-muted-foreground"
              )}
            >
              {title}
            </span>
            {badge}
          </span>
          {subtitle && <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{subtitle}</span>}
        </span>
        {trailing && <span className="shrink-0">{trailing}</span>}
        {go && <ChevronRight className="size-4 shrink-0 text-muted-foreground" />}
      </span>
      {children && <span className="mt-2.5 block">{children}</span>}
    </>
  )
  const cls = cn("block w-full px-4 py-3.5 text-left", go && "transition-colors hover:bg-muted/50")
  if (to) return <Link to={to} className={cls}>{body}</Link>
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{body}</button>
  return <div className={cls}>{body}</div>
}

/** A read-only fact: label left, value right. To let the user change it, use InlineEditRow. */
export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-center gap-3 px-4 py-2">
      <span className="shrink-0 text-[15px] text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 text-right text-[15px] font-semibold break-words">{value}</span>
    </div>
  )
}

/** A labelled control that isn't text (a SegmentedControl, a date), inside a ListCard. Text uses InlineEditRow. */
export function FieldRow({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block px-4 py-3.5">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="mt-1 block">{children}</span>
      {hint && <span className="mt-1.5 block text-[13px] leading-snug text-muted-foreground">{hint}</span>}
    </label>
  )
}

/** A white card around content that isn't a list: a question, a form, a message preview. */
export function Panel({ children }: { children: ReactNode }) {
  return <div className="animate-fade-up rounded-2xl bg-card p-5">{children}</div>
}

/** A row that turns one thing on or off: notifications, pausing a departure. */
export function ToggleRow({
  leading,
  title,
  subtitle,
  checked,
  disabled,
  onChange,
}: {
  leading?: ReactNode
  title: string
  subtitle?: ReactNode
  checked: boolean
  disabled?: boolean
  onChange: (on: boolean) => void
}) {
  return <ListRow leading={leading} title={title} subtitle={subtitle} trailing={<Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={title} />} />
}

/** A ListCard with a small caption above it: one day of trips, expired cards. */
export function ListGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 px-1 text-[13px] font-medium text-muted-foreground first-letter:uppercase">{label}</p>
      <ListCard>{children}</ListCard>
    </div>
  )
}

/** A question and its answer, closed until tapped, inside a ListCard. For FAQs. */
export function ExpandRow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 text-[15px] font-semibold">{title}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <p className="px-4 pb-4 text-[15px] leading-snug text-muted-foreground">{children}</p>
    </details>
  )
}
