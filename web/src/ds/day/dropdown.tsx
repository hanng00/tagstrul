import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import type { Option } from "./parts"

/** A setting with a few choices: the one in use, and the rest in a short list under it. Looks like the station picker. */
export function Dropdown({ value, options, label, onChange }: { value: string; options: Option[]; label: string; onChange: (v: string) => void }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    if (!open) return
    list.current?.focus({ preventScroll: true })
    list.current?.scrollIntoView({ block: "nearest" })
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  const at = options.findIndex((o) => o.value === value)
  const show = () => {
    setActive(Math.max(0, at))
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    button.current?.focus()
  }
  const pick = (v: string) => {
    close()
    if (v !== value) onChange(v)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const last = options.length - 1
    const to = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last }[e.key]
    if (to != null) setActive(to)
    else if (e.key === "Enter" || e.key === " ") pick(options[active].value)
    else if (e.key === "Escape") close()
    else {
      if (e.key === "Tab") setOpen(false)
      return
    }
    e.preventDefault()
  }

  return (
    <div ref={box} className="t-dropdown">
      <button
        ref={button}
        type="button"
        className="t-station"
        aria-label={`${label}: ${options[at]?.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
          e.preventDefault()
          show()
        }}
      >
        <span>{options[at]?.label}</span>
      </button>
      {open && (
        <div className="t-stations" data-end="b">
          <ul ref={list} role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={`${id}-${active}`} onKeyDown={onKeyDown}>
            {options.map((o, i) => (
              <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={o.value === value} data-active={i === active || undefined} onPointerMove={() => setActive(i)} onClick={() => pick(o.value)}>
                {o.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
