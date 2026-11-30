import { Link } from "react-router"
import { Check, Minus, X } from "lucide-react"
import type { Trip, TripRule } from "@/types"
import { cn } from "@/lib/utils"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { usePickTrip } from "@/lib/queries/use-trips"
import { dayHeading } from "./trip-format"

/**
 * Everything we know about one train, down to the atoms: planned and actual times at both
 * ends, each rule we judged it by, the sum, and where the data came from.
 */
export function TripSheet({ trip, onClose }: { trip: Trip | null; onClose: () => void }) {
  return (
    <Drawer open={trip !== null} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="max-h-[92svh]">
        {trip && <TripDetails trip={trip} />}
      </DrawerContent>
    </Drawer>
  )
}

export function TripDetails({ trip }: { trip: Trip }) {
  const c = trip.compensation
  return (
    <div className="overflow-y-auto px-5 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      <DrawerTitle className="text-xl font-extrabold tracking-tight">
        {trip.departurePlanned} {trip.fromStation} → {trip.toStation}
      </DrawerTitle>
      <DrawerDescription className="mt-0.5 text-[13px] text-muted-foreground">
        {dayHeading(trip.date)} · {trip.product ?? "Tåg"} {trip.train}
      </DrawerDescription>

      <Verdict trip={trip} />

      <section className="mt-4 overflow-hidden rounded-xl border border-border">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4 gap-y-1.5 px-4 py-3 text-[15px]">
          <span />
          <span className="text-xs text-muted-foreground">Planerat</span>
          <span className="text-xs text-muted-foreground">{trip.final ? "Faktiskt" : "Prognos"}</span>
          <span>Avgång {trip.fromStation}</span>
          <span className="tabular-nums">{trip.departurePlanned}</span>
          <span className="tabular-nums">{trip.cancelled ? "–" : (trip.departureActual ?? "–")}</span>
          <span className="font-semibold">Ankomst {trip.toStation}</span>
          <span className="tabular-nums font-semibold">{trip.arrivalPlanned}</span>
          <span
            className={cn(
              "tabular-nums font-semibold",
              (trip.cancelled || (trip.delayMinutes ?? 0) >= 20) && "text-destructive",
              (trip.delayMinutes ?? 0) >= 15 && (trip.delayMinutes ?? 0) < 20 && "text-amber-700 dark:text-amber-400"
            )}
          >
            {trip.cancelled ? "Inställt" : (trip.arrivalActual ?? "–")}
          </span>
        </div>
        <p className="border-t border-border px-4 py-2.5 text-[13px] text-muted-foreground">
          Vi räknar förseningen vid ankomst, som tågbolaget gör.
        </p>
      </section>

      {c && (
        <section className="mt-4">
          <h3 className="text-sm font-bold">Uträkning</h3>
          <p className="mt-1 text-[15px]">
            {trip.cancelled ? "Inställt" : `${trip.delayMinutes} min`} ger {c.percent} %. {c.cardLabel}:{" "}
            {c.cardPrice.toLocaleString("sv-SE")} kr ÷ {c.travelDays} dagar = {c.tripPrice} kr per resa.{" "}
            <span className="font-bold">
              {c.percent} % × {c.tripPrice} kr = {c.amount} kr
            </span>
          </p>
        </section>
      )}

      <section className="mt-4">
        <h3 className="text-sm font-bold">Så bedömde vi</h3>
        <ul className="mt-1.5 divide-y divide-border overflow-hidden rounded-xl border border-border">
          {trip.rules.map((rule) => (
            <RuleRow key={rule.id} rule={rule} />
          ))}
        </ul>
      </section>

      <p className="mt-4 text-[13px] text-muted-foreground">
        {trip.reason && <>Orsak enligt Trafikverket: {trip.reason}. </>}
        Källa Trafikverket, {trip.final ? "slutlig" : "preliminär, uppdateras när tåget är framme"}.
      </p>

      {trip.verdict === "paid" && trip.delayId && !trip.claimed && (
        <Link
          to={`/app/claim/${encodeURIComponent(trip.delayId)}`}
          className="mt-5 flex h-14 items-center justify-center rounded-2xl bg-primary text-[17px] font-bold text-primary-foreground"
        >
          Kräv {c?.amount} kr
        </Link>
      )}
      {trip.claimed && (
        <p className="mt-5 flex h-14 items-center justify-center gap-2 rounded-2xl bg-primary-soft font-semibold text-primary">
          <Check className="size-5" /> Krav skickat
        </p>
      )}

      <PickButton trip={trip} />

      <details className="mt-4 text-[15px]">
        <summary className="cursor-pointer py-2 font-semibold text-primary">Så bedömer vi ett tåg</summary>
        <RulesExplainer />
      </details>
    </div>
  )
}

/** "Jag åkte med detta" on another train, and its undo on a picked one. */
function PickButton({ trip }: { trip: Trip }) {
  const pick = usePickTrip()
  if (trip.claimed || (trip.mine && !trip.picked)) return null
  const undo = Boolean(trip.picked)
  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={pick.isPending}
        onClick={() => pick.mutate({ trip, undo })}
        className={cn(
          "flex h-12 w-full items-center justify-center rounded-2xl text-[15px] font-semibold disabled:opacity-60",
          undo ? "text-muted-foreground" : "border border-border bg-background text-primary"
        )}
      >
        {pick.isPending ? "Sparar…" : undo ? "Jag åkte inte med detta" : "Jag åkte med detta"}
      </button>
      {pick.isError && <p className="mt-1 text-center text-[13px] text-destructive">Det gick inte att spara. Försök igen.</p>}
    </div>
  )
}

function Verdict({ trip }: { trip: Trip }) {
  const delay = trip.delayMinutes ?? 0
  const blocker = trip.rules.find((r) => r.passed === false && r.id !== "watched")
  const v =
    trip.verdict === "unpaid"
      ? { tone: "bg-destructive/10", head: "text-destructive", title: "Sent, men ingen ersättning", body: blocker ? `${blocker.label}${blocker.detail ? `. ${blocker.detail}` : ""}.` : "En regel stoppar ersättningen." }
      : trip.verdict === "paid"
      ? { tone: "bg-destructive/10", head: "text-destructive", title: `Ersättningsbar · ${trip.compensation?.amount} kr`, body: trip.cancelled ? "Tåget ställdes in" : `${delay} min sent vid ankomst` }
      : trip.verdict === "near"
        ? { tone: "bg-amber-100 dark:bg-amber-950", head: "text-amber-800 dark:text-amber-300", title: `Ingen ersättning · ${20 - delay} min under gränsen`, body: `${delay} min sent. Gränsen är 20 min vid ankomst.` }
        : trip.verdict === "pending"
          ? { tone: "bg-muted", head: "text-foreground", title: "Inte framme än", body: `Prognos ${trip.arrivalActual ?? "saknas"}. Vi bedömer tåget när det har kommit fram.` }
          : trip.verdict === "other"
            ? { tone: "bg-muted", head: "text-foreground", title: "Inte din avgång", body: "Vi räknar tåget som går närmast den tid du bevakar. Åkte du med det här i stället? Tryck på knappen nedan." }
            : { tone: "bg-muted", head: "text-foreground", title: "I tid", body: delay > 0 ? `${delay} min sent vid ankomst` : "Kom fram enligt tidtabellen" }
  return (
    <div className={cn("mt-4 rounded-xl px-4 py-3", v.tone)}>
      <p className={cn("font-extrabold", v.head)}>{v.title}</p>
      <p className="text-[13px]">{v.body}</p>
    </div>
  )
}

function RuleRow({ rule }: { rule: TripRule }) {
  return (
    <li className={cn("grid grid-cols-[20px_minmax(0,1fr)_auto] items-start gap-2.5 px-4 py-2.5 text-[15px]", rule.passed === null && "text-muted-foreground")}>
      <span className="pt-0.5">
        {rule.passed === true ? (
          <Check className="size-4 text-primary" strokeWidth={3} />
        ) : rule.passed === false ? (
          <X className="size-4 text-amber-700 dark:text-amber-400" strokeWidth={3} />
        ) : (
          <Minus className="size-4" />
        )}
      </span>
      <span className="min-w-0">
        <span className={cn(rule.passed === false && "font-semibold")}>{rule.label}</span>
        {rule.detail && <span className="block text-[13px] text-muted-foreground">{rule.detail}</span>}
      </span>
      {rule.value && <span className="text-[13px] tabular-nums text-muted-foreground">{rule.value}</span>}
    </li>
  )
}

const RULES = [
  ["Är det ditt tåg?", "Tåget som går närmast den tid du bevakar, inom en timme. Åkte du med ett annat säger du det, så räknar vi det i stället."],
  ["Hur sent kom det fram?", "Vi jämför planerad och faktisk ankomst enligt Trafikverket. 20 minuter eller mer ger ersättning."],
  ["Gäller ditt kort på tåget?", "Movingo gäller bara på vissa bolags tåg. Vi kollar vem som körde det."],
  ["Var det akut?", "Ändringar aviserade mer än 72 timmar innan räknas som ny tidtabell."],
  ["Gällde ditt kort den dagen?", "Kortet måste ha gällt resdagen, inte idag."],
  ["Hinner du kräva?", "Du har 30 dagar från att vi hittade förseningen."],
] as const

function RulesExplainer() {
  return (
    <div className="pb-2">
      <ol className="mt-1 space-y-2">
        {RULES.map(([q, a], i) => (
          <li key={q} className="grid grid-cols-[20px_minmax(0,1fr)] gap-2.5">
            <span className="font-bold tabular-nums">{i + 1}</span>
            <span>
              <span className="font-semibold">{q}</span>
              <span className="block text-[13px] text-muted-foreground">{a}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[13px] text-muted-foreground">
        20–39 min ger 50 %, 40–59 min 75 %, 60+ min eller inställt 100 % av kortets pris per resdag. Tågbolaget
        har sista ordet.
      </p>
    </div>
  )
}
