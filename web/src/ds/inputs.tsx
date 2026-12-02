import { stations } from "@/lib/stations"

/** A text or number input in the design system's size. */
export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }) {
  const { mono, className: _ignored, ...rest } = props
  void _ignored
  return (
    <input
      {...rest}
      className={
        "h-12 w-full rounded-xl border border-input bg-background px-4 text-base outline-none placeholder:text-muted-foreground focus:border-foreground" +
        (mono ? " font-mono tracking-wider uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case" : "")
      }
    />
  )
}

/** Several lines of text: a message to us. */
export function TextArea(props: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "className">) {
  return (
    <textarea
      rows={4}
      {...props}
      className="w-full resize-none rounded-xl border border-input bg-background px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus:border-foreground"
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
