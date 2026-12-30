import { ChevronRight } from "lucide-react"

/** One late train to recognise and tap: when, how late, and what it's worth. */
export function LateTrainRow({ time, day, late, amount, onClick }: { time: string; day: string; late: string; amount: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-3xl bg-card px-5 py-4 text-left transition-[scale] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-lead tabular-nums">
          {time}, {late.toLowerCase()}
        </span>
        <span className="block text-body text-muted-foreground first-letter:uppercase">{day}</span>
      </span>
      <span className="text-lead text-primary tabular-nums">{amount}</span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  )
}
