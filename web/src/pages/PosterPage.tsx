import { useSearchParams } from "react-router"
import { SEO } from "@/components/SEO"
import { MALARTAG_STATIONS } from "@/data/malartag-stations"
import { Note, PrimaryButton, TextInput } from "@/ds"
import { Poster } from "@/features/poster/Poster"
import { usePairStats } from "@/lib/queries"
import { knownCardPrice, nextRound, pickDeparture, posterDepartures, shortStation, type PosterVersion } from "@/lib/poster"
import { posterUrl } from "@/lib/poster-url"
import { cn } from "@/lib/utils"

const isStation = (name: string) => MALARTAG_STATIONS.includes(name)
const ROUND = /^\d{4}-(0[1-9]|1[0-2])$/

/**
 * Type a route, get a poster: the departure, its record, the amounts and a tagged QR code.
 * Every choice is in the address, so a poster can be saved as a link and printed again.
 */
export function PosterPage() {
  const [params, setParams] = useSearchParams()
  const set = (changes: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k)
        return next
      },
      { replace: true }
    )

  const from = params.get("fran") ?? "Uppsala C"
  const to = params.get("till") ?? "Stockholm C"
  const valid = isStation(from) && isStation(to) && from !== to
  const atHome = params.get("vid") !== "till"
  const station = atHome ? from : to
  const toward = atHome ? to : from
  const version: PosterVersion = params.get("variant") === "b" ? "b" : "a"
  const typedRound = params.get("omgang") ?? nextRound(new Date())
  const round = ROUND.test(typedRound) ? typedRound : nextRound(new Date())
  const typedPrice = params.get("pris")
  const cardPrice = typedPrice ? Number(typedPrice) || undefined : knownCardPrice(from, to)

  // A route nobody asked for lately can time out the first time and answer the second.
  const { data: stats, isLoading, isError, refetch } = usePairStats(valid ? from : "", valid ? to : "", { retry: 2 })
  const direction = atHome ? "out" : "back"
  const departures = stats ? posterDepartures(stats, direction) : []
  const suggested = stats && pickDeparture(stats, direction)
  const departure = departures.find((d) => d.time === params.get("tid")) ?? suggested
  const operatorKnown = departures.some((d) => d.operator)
  // The page opens on the route the way the reader is heading.
  const url = valid ? posterUrl({ from: station, to: toward, round, version, station }) : ""

  return (
    <div className="flex min-h-svh flex-col bg-muted lg:flex-row print:block print:min-h-0 print:bg-white">
      <SEO title="Affisch" description="Skriv en sträcka och få en affisch att skriva ut, med tågets statistik och en egen QR-kod." canonical="/poster" />
      <style>{`@media print { @page { size: A4; margin: 0 } html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact } }`}</style>

      <form className="flex w-full shrink-0 flex-col gap-5 bg-background p-6 lg:min-h-svh lg:w-[360px] print:hidden" onSubmit={(e) => (e.preventDefault(), window.print())}>
        <h1 className="text-2xl font-extrabold tracking-tight">Gör en affisch</h1>

        <Field label="Pendlar från">
          <StationField value={from} onChange={(v) => set({ fran: v, tid: null, pris: null })} />
        </Field>
        <Field label="Till">
          <StationField value={to} onChange={(v) => set({ till: v, tid: null, pris: null })} />
        </Field>

        {valid && (
          <>
            <Choice
              label="Affischen hänger på"
              value={atHome ? "fran" : "till"}
              onChange={(v) => set({ vid: v, tid: null })}
              options={[{ value: "fran", label: shortStation(from) }, { value: "till", label: shortStation(to) }]}
            />
            <Choice
              label="Börjar med"
              value={version}
              onChange={(v) => set({ variant: v })}
              options={[{ value: "a", label: "Tåget" }, { value: "b", label: "Pengarna" }]}
            />
            {version === "a" && departures.length > 0 && (
              <Field label="Avgång">
                <select
                  className="h-12 w-full rounded-xl border border-input bg-background px-3 text-base tabular-nums outline-none focus:border-foreground"
                  value={departure?.time ?? ""}
                  onChange={(e) => set({ tid: e.target.value === suggested?.time ? null : e.target.value })}
                >
                  {!departure && <option value="">Välj en avgång</option>}
                  {departures.map((d) => (
                    <option key={d.time} value={d.time}>
                      {d.time}, {d.paying} av {d.runs} sena{d.time === suggested?.time ? " (förslag)" : ""}
                    </option>
                  ))}
                </select>
                {!operatorKnown && <Note>Listan kan innehålla tåg där Movingo inte gäller. Kolla avgången innan du skriver ut.</Note>}
              </Field>
            )}
            <Field label="Pris på 30-dagarskortet, kr">
              <TextInput inputMode="numeric" value={typedPrice ?? cardPrice ?? ""} placeholder="Fyll i för att visa kronor" onChange={(e) => set({ pris: e.target.value.replace(/\D/g, "") })} />
            </Field>
            <Field label="Månad den sätts upp">
              <TextInput type="month" value={round} onChange={(e) => set({ omgang: e.target.value })} />
            </Field>
            <PrimaryButton type="submit" disabled={isLoading}>Skriv ut eller spara PDF</PrimaryButton>
            <p className="text-[13px] leading-snug break-all text-muted-foreground">
              QR-koden går till{" "}
              {url.replace("https://", "")}
            </p>
          </>
        )}
      </form>

      <main className="flex flex-1 items-start justify-center overflow-auto p-8 print:block print:overflow-hidden print:p-0">
        {!valid ? (
          <p className="mt-24 max-w-sm text-center text-muted-foreground">Välj två olika stationer på Mälartågens linjer, så ritas affischen här.</p>
        ) : isLoading ? (
          <div className="h-[1123px] w-[794px] shrink-0 animate-pulse bg-card" aria-label="Hämtar tågen" />
        ) : (
          <div className="flex flex-col gap-4">
            {(isError || !stats) && (
              <p className="rounded-xl bg-card px-4 py-3 text-[15px] print:hidden">
                Tågdata kom inte fram, så affischen saknar statistik.{" "}
                <button type="button" className="font-semibold text-primary underline" onClick={() => void refetch()}>Försök igen</button>
              </p>
            )}
            <div className="shadow-xl print:shadow-none">
              <Poster version={version} toward={toward} url={url} stats={stats} departure={departure} cardPrice={cardPrice} />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[15px] font-semibold">{label}</span>
      {children}
    </label>
  )
}

function StationField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full rounded-xl border border-input bg-background px-3 text-base outline-none focus:border-foreground">
      {!isStation(value) && <option value={value}>{value || "Välj station"}</option>}
      {MALARTAG_STATIONS.map((s) => <option key={s}>{s}</option>)}
    </select>
  )
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[15px] font-semibold">{label}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {options.map((o) => (
          <label key={o.value} className={cn("cursor-pointer rounded-lg px-3 py-2 text-center text-[15px] has-focus-visible:ring-2 has-focus-visible:ring-ring", value === o.value ? "bg-card font-semibold" : "text-muted-foreground")}>
            <input type="radio" className="sr-only" name={label} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
