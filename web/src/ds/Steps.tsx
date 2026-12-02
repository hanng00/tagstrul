import type { ReactNode } from "react"
import { Check } from "lucide-react"
import { Leading, ListCard, ListRow } from "./lists"

export interface Step {
  title: ReactNode
  body?: ReactNode
  /** For progress: done steps get a tick, the rest stay grey. */
  done?: boolean
}

/**
 * Steps in order. `numbered` explains what's ahead (1, 2, 3). `progress` shows how far
 * something has come, a tick per step that has happened.
 */
export function Steps({ steps, mode = "numbered" }: { steps: Step[]; mode?: "numbered" | "progress" }) {
  return (
    <ListCard>
      {steps.map((s, i) => (
        <ListRow
          key={i}
          leading={
            mode === "numbered" ? (
              <Leading tone="muted">{i + 1}</Leading>
            ) : s.done ? (
              <Leading><Check className="size-4" strokeWidth={3} /></Leading>
            ) : (
              <Leading tone="outline">{null}</Leading>
            )
          }
          title={s.title}
          subtitle={s.body}
          dimmed={mode === "progress" && !s.done}
        />
      ))}
    </ListCard>
  )
}
