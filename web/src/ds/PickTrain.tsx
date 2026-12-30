import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { tick } from "./touch"

/** A late train to tick: the whole row is the target, and the tick springs in. */
export function PickTrain({ day, detail, amount, on, onToggle }: { day: string; detail: string; amount: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={() => {
        tick()
        onToggle()
      }}
      className={cn(
        "flex w-full items-center gap-4 rounded-2xl px-5 py-4 text-left transition-[background-color,scale] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        on ? "bg-primary-soft" : "bg-card"
      )}
    >
      <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200", on ? "border-primary bg-primary" : "border-input")}>
        <Check className={cn("size-4 text-primary-foreground transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]", on ? "scale-100" : "scale-0")} strokeWidth={3.5} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lead first-letter:uppercase">{day}</span>
        <span className="block text-body text-muted-foreground">{detail}</span>
      </span>
      <span className={cn("text-lead tabular-nums", on ? "text-primary" : "text-muted-foreground")}>{amount}</span>
    </button>
  )
}
