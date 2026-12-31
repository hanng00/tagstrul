import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { Arrow } from "./parts"

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")

/** Stations matching what's typed, the ones that start with it first. "orebro" finds Örebro. */
// eslint-disable-next-line react-refresh/only-export-components
export function searchStations(stations: string[], query: string) {
  const q = plain(query.trim())
  if (!q) return stations
  return stations.filter((s) => plain(s).includes(q)).sort((a, b) => Number(plain(b).startsWith(q)) - Number(plain(a).startsWith(q)))
}

interface RoutePickerProps {
  a: string
  b: string
  stations: string[]
  /** Shown first, before anything is typed. */
  common?: string[]
  onChange: (r: { a: string; b: string }) => void
}

/** Two stations. Each opens a short list under it that can be searched. It covers both directions. */
export function RoutePicker({ a, b, stations, common = [], onChange }: RoutePickerProps) {
  const [open, setOpen] = useState<"a" | "b" | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const buttons = useRef<Record<"a" | "b", HTMLButtonElement | null>>({ a: null, b: null })
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(null)
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])
  const close = () => {
    if (open) buttons.current[open]?.focus()
    setOpen(null)
  }
  const field = (end: "a" | "b", value: string, label: string) => (
    <button
      ref={(el) => void (buttons.current[end] = el)}
      type="button"
      className="t-station"
      aria-label={`${label}: ${value}`}
      aria-haspopup="listbox"
      aria-expanded={open === end}
      onClick={() => setOpen(open === end ? null : end)}
    >
      <span>{value}</span>
    </button>
  )
  return (
    <div ref={box} className="t-route">
      {field("a", a, "Ena stationen")}
      <span>
        <Arrow to="both" />
      </span>
      {field("b", b, "Andra stationen")}
      {open && (
        <StationList
          key={open}
          end={open}
          value={open === "a" ? a : b}
          stations={stations.filter((s) => s !== (open === "a" ? b : a))}
          common={common}
          onClose={close}
          onPick={(s) => {
            close()
            onChange(open === "a" ? { a: s, b } : { a, b: s })
          }}
        />
      )}
    </div>
  )
}

function StationList({ end, value, stations, common, onPick, onClose }: { end: "a" | "b"; value: string; stations: string[]; common: string[]; onPick: (s: string) => void; onClose: () => void }) {
  const id = useId()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(-1)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // With a finger the keyboard would cover the list, so it waits until they tap the search field.
    if (matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: "nearest" })
  }, [])
  const first = query ? [] : common.filter((s) => stations.includes(s))
  const found = [...first, ...searchStations(stations, query).filter((s) => !first.includes(s))]
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") return onClose()
    if (e.key === "Enter") {
      e.preventDefault()
      const pick = found[active] ?? (query ? found[0] : undefined)
      if (pick) onPick(pick)
      return
    }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = Math.max(0, Math.min(found.length - 1, active + step))
    setActive(next)
    document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" })
  }
  return (
    <div ref={box} className="t-stations" data-end={end} onKeyDown={onKeyDown}>
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Sök station"
        aria-expanded="true"
        aria-controls={id}
        aria-activedescendant={active < 0 ? undefined : `${id}-${active}`}
        placeholder="Sök station"
        autoComplete="off"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(-1)
        }}
      />
      <ul id={id} role="listbox" aria-label="Stationer">
        {found.map((s, i) => (
          <li key={s} id={`${id}-${i}`} role="option" aria-selected={s === value} data-active={i === active || undefined} data-last={(first.length > 0 && i === first.length - 1) || undefined} onClick={() => onPick(s)}>
            {s}
          </li>
        ))}
        {!found.length && <li data-none>Ingen station heter så</li>}
      </ul>
    </div>
  )
}
