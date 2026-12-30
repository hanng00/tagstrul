import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { tick } from "./touch"

/** One of a few answers to a question. The picked one fills with green. */
export function Choice({ label, amount, selected, onSelect }: { label: string; amount?: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => {
        tick()
        onSelect()
      }}
      className={cn(
        "flex min-h-14 w-full items-center gap-4 rounded-3xl px-5 py-3 text-left text-body font-bold transition-[background-color,color,scale] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        selected ? "bg-primary text-primary-foreground" : "bg-card"
      )}
    >
      <span className="flex-1">{label}</span>
      {amount && <span className={cn("tabular-nums", !selected && "text-primary")}>{amount}</span>}
      <Check className={cn("size-5 shrink-0 transition-[scale,opacity] duration-300", selected ? "scale-100 opacity-100" : amount ? "hidden" : "scale-50 opacity-0")} strokeWidth={3} aria-hidden />
    </button>
  )
}
