import type { ReactNode } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { AmountDisplay, StatusBadge } from "./text"
import { Leading, ListCard, ListRow } from "./lists"
import { shortDay } from "./format"

export interface TrainLike {
  scheduledDeparture: string
  fromStation: string
  toStation: string
  date: string
  delayMinutes: number
  cancelled?: boolean
  estimatedCompensation?: number
}


/** → for the trip in, ← for the trip home. */
export function DirectionIcon({ dir, size = "md" }: { dir: "out" | "back"; size?: "sm" | "md" }) {
  const Icon = dir === "out" ? ArrowRight : ArrowLeft
  return <Icon className={cn(size === "sm" ? "size-3.5" : "size-[18px]")} aria-label={dir === "out" ? "dit" : "hem"} />
}

/** How late: "+42 min" in red, or "Inställt". */
export function DelayBadge({ minutes, cancelled }: { minutes: number; cancelled?: boolean }) {
  return <StatusBadge tone="danger">{cancelled ? "Inställt" : `+${minutes} min`}</StatusBadge>
}

/**
 * A late train as a row: departure time, where it went, the day and how late, and what it's
 * worth. Used for trips to claim, claims sent, and the train a tip is about.
 */
export function TrainRow({
  train,
  to,
  trailing,
  subtitle,
  warning,
  children,
}: {
  train: TrainLike
  /** Under the row, full width: a Meter. */
  children?: ReactNode
  to?: string
  trailing?: ReactNode
  /** Replaces the day and delay line. */
  subtitle?: ReactNode
  /** Red text after the delay, e.g. "4 dagar kvar att kräva". */
  warning?: string
}) {
  return (
    <ListRow
      to={to}
      leading={<Leading tone="plain">{train.cancelled ? <s className="text-muted-foreground">{train.scheduledDeparture}</s> : train.scheduledDeparture}</Leading>}
      title={`mot ${train.toStation}`}
      subtitle={
        subtitle ?? (
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap">
            <span className="first-letter:uppercase">{shortDay(train.date)}</span>
            <DelayBadge minutes={train.delayMinutes} cancelled={train.cancelled} />
            {warning && <span className="font-semibold text-destructive">{warning}</span>}
          </span>
        )
      }
      trailing={trailing ?? (train.estimatedCompensation !== undefined && <AmountDisplay kr={train.estimatedCompensation} approx />)}
    >
      {children}
    </ListRow>
  )
}

/** One train on its own card. */
export function TrainCard(props: Parameters<typeof TrainRow>[0]) {
  return (
    <ListCard>
      <TrainRow {...props} />
    </ListCard>
  )
}
