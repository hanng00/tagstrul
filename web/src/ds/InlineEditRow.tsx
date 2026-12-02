import { useId, useState, type ReactNode } from "react"
import { Check, ChevronRight, X } from "lucide-react"
import { formatPhone, getPhoneDigits } from "@/components/ui-extended/phone-utils"
import { cn } from "@/lib/utils"
import { checkValue, type Kind } from "./check"
import { useEditing } from "./edit-context"


const KIND: Record<Kind, { type: string; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; autoComplete?: string }> = {
  text: { type: "text" },
  tel: { type: "tel", inputMode: "tel", autoComplete: "tel" },
  email: { type: "email", inputMode: "email", autoComplete: "email" },
  number: { type: "text", inputMode: "numeric" },
  time: { type: "time" },
}

const rowCls = "flex min-h-[52px] items-center gap-3 px-4 py-2"
const labelCls = "shrink-0 text-[15px] text-muted-foreground"
const valueCls = "min-w-0 flex-1 text-right text-[15px] font-semibold"
const inputCls =
  "min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-0.5 text-right text-[15px] font-semibold outline-none ring-1 ring-primary/40 placeholder:font-normal placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/60"
const iconBtn = "flex size-8 shrink-0 items-center justify-center rounded-full transition-colors"

interface BaseProps {
  label: string
  placeholder?: string
  kind?: Kind
  mono?: boolean
  /** Extra check on top of the kind's own. Return the error line, or null. */
  validate?: (v: string) => string | null
}

/**
 * A fact that can be changed in its own row. Resting, it reads like a DetailRow: label left,
 * value right, "Ändra". Editing, the value becomes a compact input in the same place and
 * "Ändra" becomes ✓ and ✕: the row keeps its height. Enter saves, Escape cancels. Only one
 * row in a ListCard edits at a time. An error is the one line the row may grow by.
 *
 * `live` is for forms being filled in for the first time (Kom igång, Logga in): always an
 * input, every keystroke goes to onSave, no buttons.
 */
export function InlineEditRow({
  label,
  value,
  onSave,
  placeholder,
  kind = "text",
  mono,
  validate,
  live,
  editLabel = "Ändra",
  display,
}: BaseProps & {
  value: string
  onSave: (v: string) => void
  live?: boolean
  editLabel?: string
  /** What the row shows at rest, when it differs from the value (a masked personnummer). */
  display?: string
}) {
  const id = useId()
  const group = useEditing()
  const [localEditing, setLocalEditing] = useState(false)
  const editing = live || (group ? group.editing === id : localEditing)
  const setEditing = (on: boolean) => (group ? group.setEditing(on ? id : null) : setLocalEditing(on))
  const [draft, setDraft] = useState(value)
  const [error, setError] = useState<string | null>(null)
  const k = KIND[kind]
  const shown = display ?? (kind === "tel" ? formatPhone(value) : value)

  function open() {
    setDraft(kind === "tel" ? formatPhone(value) : value)
    setError(null)
    setEditing(true)
  }
  function save() {
    const v = kind === "tel" ? getPhoneDigits(draft) : draft.trim()
    const err = checkValue(kind, draft) ?? validate?.(v) ?? null
    if (err) return setError(err)
    setEditing(false)
    if (v !== value) onSave(v)
  }
  function cancel() {
    setError(null)
    setEditing(false)
  }
  function change(raw: string) {
    const next = kind === "tel" ? formatPhone(raw) : mono ? raw.toUpperCase() : raw
    setDraft(next)
    if (error) setError(null)
    if (live) onSave(kind === "tel" ? getPhoneDigits(next) : next)
  }

  return (
    <div>
      <div className={cn(rowCls, editing && !live && "bg-primary-soft/30")}>
        <label htmlFor={id} className={labelCls}>
          {label}
        </label>
        {editing ? (
          <input
            id={id}
            autoFocus={!live}
            onFocus={(e) => !live && e.currentTarget.select()}
            value={live ? (kind === "tel" ? formatPhone(value) : value) : draft}
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => {
              if (live) return
              if (e.key === "Enter") save()
              if (e.key === "Escape") cancel()
            }}
            placeholder={placeholder}
            type={k.type}
            inputMode={k.inputMode}
            autoComplete={k.autoComplete}
            aria-invalid={Boolean(error)}
            className={cn(inputCls, mono && "font-mono tracking-wider", live && "ring-0 focus:ring-0")}
          />
        ) : (
          <span className={cn(valueCls, mono && "font-mono tracking-wider", !shown && "font-normal text-muted-foreground")}>{shown || "Saknas"}</span>
        )}
        {!live &&
          (editing ? (
            <span className="-mr-2 flex shrink-0">
              <button type="button" onClick={save} aria-label="Spara" className={cn(iconBtn, "text-primary hover:bg-primary-soft")}>
                <Check className="size-4" strokeWidth={3} />
              </button>
              <button type="button" onClick={cancel} aria-label="Avbryt" className={cn(iconBtn, "text-muted-foreground hover:bg-muted")}>
                <X className="size-4" strokeWidth={3} />
              </button>
            </span>
          ) : (
            <button type="button" onClick={open} className="-mr-2 shrink-0 rounded-lg px-2 py-1 text-[13px] font-semibold text-primary hover:bg-muted">
              {editLabel}
            </button>
          ))}
      </div>
      {error && <p className="-mt-1 px-4 pb-2 text-right text-[13px] text-destructive">{error}</p>}
    </div>
  )
}

/**
 * A value chosen from a list (a Movingo card, a station): reads like InlineEditRow, with a
 * chevron, and opens a picker in a Sheet.
 */
export function PickerRow({ label, value, placeholder = "Välj", onPick }: { label: string; value?: ReactNode; placeholder?: string; onPick: () => void }) {
  return (
    <button type="button" onClick={onPick} className={cn(rowCls, "w-full text-left transition-colors hover:bg-muted/50")}>
      <span className={labelCls}>{label}</span>
      <span className={cn(valueCls, !value && "font-normal text-primary")}>{value || placeholder}</span>
      <ChevronRight className="-mr-1 size-4 shrink-0 text-muted-foreground" />
    </button>
  )
}
