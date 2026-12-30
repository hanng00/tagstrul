import type { ReactNode } from "react"
import { Link } from "react-router"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

type ActionProps = {
  children: ReactNode
  /** A link when set, a button otherwise. */
  to?: string
  onClick?: () => void
  disabled?: boolean
  loading?: boolean
  icon?: ReactNode
  type?: "button" | "submit"
}

const base =
  "inline-flex w-full items-center justify-center gap-2 transition-[background-color,scale] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

const styles = {
  primary: "h-14 rounded-2xl bg-primary text-lead text-primary-foreground hover:bg-primary/90",
  secondary: "h-13 rounded-2xl border border-border bg-card text-body font-semibold text-foreground hover:bg-muted",
  quiet: "h-11 rounded-xl text-body font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
  onGreen: "h-14 rounded-2xl bg-card text-lead text-primary hover:bg-primary-soft",
  danger: "h-11 rounded-xl text-body font-semibold text-destructive hover:bg-destructive/5",
}

function Action({ variant, to, onClick, disabled, loading, icon, children, type = "button" }: ActionProps & { variant: keyof typeof styles }) {
  const content = (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </>
  )
  if (to && !disabled) {
    return (
      <Link to={to} className={cn(base, styles[variant])}>
        {content}
      </Link>
    )
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading} className={cn(base, styles[variant])}>
      {content}
    </button>
  )
}

/** The one thing to do on a screen. At most one per screen. */
export function PrimaryButton(props: ActionProps) {
  return <Action variant="primary" {...props} />
}

/** The one thing to do on a ClaimPage, white on its green bar. */
export function ClaimButton(props: ActionProps) {
  return <Action variant="onGreen" {...props} />
}

/** An alternative next to a primary action, or the main action of a less important block. */
export function SecondaryButton(props: ActionProps) {
  return <Action variant="secondary" {...props} />
}

/** Back, cancel, and other ways out. `danger` for removing something. */
export function QuietButton({ danger, ...props }: ActionProps & { danger?: boolean }) {
  return <Action variant={danger ? "danger" : "quiet"} {...props} />
}

/**
 * The screen's primary action, pinned above the tab bar while the content scrolls under it.
 * `noTabBar` for screens outside the app (login, Kom igång), pinned to the bottom.
 */
export function StickyAction({ children, noTabBar }: { children: ReactNode; noTabBar?: boolean }) {
  return (
    <div
      className={cn(
        "sticky z-30 mt-auto space-y-1 bg-gradient-to-t from-background from-70% to-transparent pt-6 pb-3",
        noTabBar ? "bottom-0 pb-6" : "bottom-[calc(4rem+env(safe-area-inset-bottom))]"
      )}
    >
      {children}
    </div>
  )
}

/** Two to four choices, one picked. Same look as Resor / Statistik. */
export function SegmentedControl<T extends string | number>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode }[]
  label: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid rounded-xl bg-muted p-1 text-body font-semibold"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex min-w-0 items-center justify-center gap-1.5 truncate rounded-lg px-2 py-2.5 transition-colors",
            value === o.value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A round icon-only button, e.g. refresh. Always give it a label. */
export function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="-mt-2 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
    >
      {children}
    </button>
  )
}
