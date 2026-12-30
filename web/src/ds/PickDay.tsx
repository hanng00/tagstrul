import { cn } from "@/lib/utils"
import { tick } from "./touch"

/**
 * One day's late trains: which one were you on? You ride one at a time, so picking another
 * moves the choice, and picking the same one again takes it back.
 */
export function PickDay({
  day,
  amount,
  trains,
  picked,
  onPick,
}: {
  day: string
  /** What the picked train pays, once there is one. */
  amount?: string
  trains: { id: string; time: string; detail: string }[]
  picked?: string
  onPick: (id: string | undefined) => void
}) {
  return (
    <div role="radiogroup" aria-label={day} className={cn("rounded-3xl px-5 py-4 transition-colors duration-300", picked ? "bg-primary-soft" : "bg-card")}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-lead first-letter:uppercase">{day}</p>
        {amount && <p className="animate-fade-in text-lead text-primary tabular-nums">{amount}</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {trains.map((t) => {
          const on = t.id === picked
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                tick()
                onPick(on ? undefined : t.id)
              }}
              className={cn(
                "flex h-11 items-center gap-2 rounded-full px-4 text-body tabular-nums transition-[background-color,color,scale] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                on ? "bg-primary text-primary-foreground" : "bg-muted"
              )}
            >
              <span className="font-bold">{t.time}</span>
              <span className={on ? "" : "text-muted-foreground"}>{t.detail}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
