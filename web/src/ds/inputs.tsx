import { stations } from "@/lib/stations"

/** A text or number input in the design system's size. */
export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }) {
  const { mono, className: _ignored, ...rest } = props
  void _ignored
  return (
    <input
      {...rest}
      className={
        "h-14 w-full rounded-2xl border border-input bg-background px-4 text-body outline-none placeholder:text-muted-foreground focus:border-foreground" +
        (mono ? " font-mono tracking-wider uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case" : "")
      }
    />
  )
}

/** An amount in kronor, as big as a question: digits only, "kr" after it. */
export function MoneyInput({ value, onChange, label, placeholder }: { value: string; onChange: (digits: string) => void; label: string; placeholder?: string }) {
  const grouped = (s: string) => (s ? Number(s).toLocaleString("sv-SE") : "")
  return (
    <label className="flex h-18 items-center gap-3 rounded-2xl border-2 border-input bg-card px-5 text-title focus-within:border-primary">
      <input
        aria-label={label}
        inputMode="numeric"
        autoComplete="off"
        value={grouped(value)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        placeholder={placeholder}
        className="w-0 min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground/40"
      />
      <span className="text-muted-foreground">kr</span>
    </label>
  )
}

/** Several lines of text: a message to us. */
export function TextArea(props: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "className">) {
  return (
    <textarea
      rows={4}
      {...props}
      className="w-full resize-none rounded-xl border border-input bg-background px-4 py-3 text-body outline-none placeholder:text-muted-foreground focus:border-foreground"
    />
  )
}

const STATION_LIST_ID = "ds-stations"

/** A station, typed with suggestions from every station in Sweden. */
export function StationInput(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "list">) {
  return (
    <>
      <TextInput {...props} list={STATION_LIST_ID} autoComplete="off" />
      <datalist id={STATION_LIST_ID}>
        {stationNames.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
    </>
  )
}

const stationNames = [...new Set(stations.map((s) => s.name))]

/** One field in a claim's question: its name above, white against the page. */
export function AskInput({ label, ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> & { label: string }) {
  return (
    <label className="block text-body font-bold">
      {label}
      <input
        autoComplete="off"
        {...props}
        className="mt-2 block h-16 w-full rounded-2xl border-2 border-input bg-card px-5 text-lead outline-none placeholder:text-muted-foreground/60 focus:border-primary"
      />
    </label>
  )
}
