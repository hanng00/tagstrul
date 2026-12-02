import { useState, type ReactNode } from "react"
import { Check } from "lucide-react"
import { Panel } from "./lists"
import { PrimaryButton, QuietButton, SecondaryButton } from "./buttons"

export interface Answer {
  label: ReactNode
  /** Runs the answer. Return a promise to show the buttons as busy. */
  onSelect?: () => unknown
  /** Asks a follow-up instead of answering: what it shows in place of the answers. */
  then?: (back: () => void) => ReactNode
}

/**
 * One question, one likely answer as the big button, the rest as smaller ones. A secondary
 * answer can open a follow-up ("Nej" → "Inte än" or "De sa nej") inside the same card.
 */
export function QuestionCard({
  eyebrow,
  question,
  context,
  primary,
  secondary,
}: {
  eyebrow?: ReactNode
  question: ReactNode
  context?: ReactNode
  primary: Answer
  secondary: Answer[]
}) {
  const [follow, setFollow] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (a: Answer) => {
    setBusy(true)
    try {
      await a.onSelect?.()
    } finally {
      setBusy(false)
    }
  }
  const back = () => setFollow(null)

  return (
    <Panel>
      {eyebrow && <p className="text-[13px] text-muted-foreground">{eyebrow}</p>}
      <h3 className="mt-0.5 text-xl font-bold tracking-tight">{question}</h3>
      {context && <div className="mt-1 text-[15px] leading-snug text-muted-foreground">{context}</div>}

      <div className="mt-4">
        {follow !== null && secondary[follow]?.then ? (
          <>
            {secondary[follow].then!(back)}
            <div className="mt-2">
              <QuietButton onClick={back}>Tillbaka</QuietButton>
            </div>
          </>
        ) : (
          <>
            <PrimaryButton loading={busy} icon={<Check className="size-4" />} onClick={() => run(primary)}>
              {primary.label}
            </PrimaryButton>
            <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${secondary.length}, minmax(0, 1fr))` }}>
              {secondary.map((a, i) => (
                <SecondaryButton key={i} disabled={busy} onClick={() => (a.then ? setFollow(i) : run(a))}>
                  {a.label}
                </SecondaryButton>
              ))}
            </div>
          </>
        )}
      </div>
    </Panel>
  )
}

/** A follow-up choice inside a QuestionCard: a bold line and a quieter explanation. */
export function ChoiceButton({ title, detail, icon, onClick, disabled }: { title: string; detail?: string; icon?: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-start gap-2 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-muted disabled:opacity-50"
    >
      {icon && <span className="mt-0.5">{icon}</span>}
      <span>
        <span className="block text-[15px] font-semibold">{title}</span>
        {detail && <span className="block text-[13px] text-muted-foreground">{detail}</span>}
      </span>
    </button>
  )
}
