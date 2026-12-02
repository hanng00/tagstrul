import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { formatKr } from "@/pages/home/format"

type Tone = "neutral" | "strong" | "danger" | "success"

const badgeTones: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  strong: "bg-foreground text-background",
  danger: "bg-destructive/10 text-destructive",
  success: "bg-primary-soft text-primary",
}

/** A short state next to a title: "Pausad", "+42 min", "Exakt". */
export function StatusBadge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[12px] font-semibold whitespace-nowrap", badgeTones[tone])}>
      {children}
    </span>
  )
}

/** How many things wait for the user. Hidden at zero. */
export function CountDot({ count, label }: { count: number; label?: string }) {
  if (count <= 0) return null
  return (
    <span
      aria-label={label ?? `${count} väntar`}
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[12px] font-bold text-white tabular-nums"
    >
      {count}
    </span>
  )
}

const amountSizes = {
  sm: "text-[15px] font-bold",
  md: "text-xl font-extrabold",
  lg: "text-[34px] leading-none font-extrabold tracking-tight",
}

/**
 * Money. `approx` for what we expect (~85 kr), plain for what was paid. `primary` for money
 * the user has won back.
 */
export function AmountDisplay({
  kr,
  approx,
  size = "sm",
  tone = "default",
}: {
  kr: number
  approx?: boolean
  size?: keyof typeof amountSizes
  tone?: "default" | "primary" | "muted"
}) {
  return (
    <span
      className={cn(
        "whitespace-nowrap tabular-nums",
        amountSizes[size],
        tone === "primary" && "text-primary",
        tone === "muted" && "text-muted-foreground"
      )}
    >
      {approx && "~"}
      {formatKr(kr)}
    </span>
  )
}

/** A thin bar for "how far along": the wait for money, or the card paying for itself. */
export function Meter({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${pct}%` }} />
    </div>
  )
}

/** Small grey text under a block: how something works, or where data comes from. */
export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-2 px-1 text-[13px] leading-snug text-muted-foreground">{children}</p>
}

/** What someone else will receive: a message and its link, as they'll see it. */
export function MessagePreview({ text, link }: { text: string; link: string }) {
  return (
    <div className="animate-fade-up rounded-2xl bg-card p-4">
      <p className="text-[15px] leading-snug">{text}</p>
      <p className="mt-2 text-[15px] font-semibold text-primary">{link}</p>
    </div>
  )
}

/** Two or three key figures side by side: "3 av 40 sena", "42 min". */
export function StatGrid({ stats }: { stats: { value: ReactNode; label: string }[] }) {
  return (
    <div className="animate-fade-up grid gap-px overflow-hidden rounded-2xl bg-border" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
      {stats.map((s) => (
        <div key={s.label} className="bg-card px-4 py-4">
          <p className="text-2xl font-extrabold tracking-tight tabular-nums">{s.value}</p>
          <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{s.label}</p>
        </div>
      ))}
    </div>
  )
}
