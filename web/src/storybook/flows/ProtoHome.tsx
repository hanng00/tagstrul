import { useState } from "react"
import { Check, ChevronRight, RefreshCw, UserPlus } from "lucide-react"
import { ClaimRow } from "@/pages/home/ClaimRow"
import { WalletCard } from "@/pages/home/WalletCard"
import { countWord, formatKr } from "@/pages/home/format"
import { cn } from "@/lib/utils"
import type { Trip } from "@/types"
import { tripLog } from "../tripFixtures"
import { useNav } from "./nav"
import { needsAnswer, useProto } from "./data"
import { primaryButton, Segmented, SectionTitle, StickyAction } from "./parts"

function todayLabel() {
  const s = new Date().toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * Home with a clear order: what to claim (the hero), what needs an answer, how the week's
 * trains ran, and the money. Each block has a heading so it's obvious what it is.
 */
export function ProtoHome() {
  const { delays, claims, cards, received } = useProto()
  const { go } = useNav()
  const toClaim = delays.filter((d) => d.claimable && !d.claimed && !d.dismissed)
  const total = toClaim.reduce((s, d) => s + d.estimatedCompensation, 0)
  const answers = claims.filter(needsAnswer)
  const waiting = claims.filter((c) => c.status === "submitted" && !needsAnswer(c))
  const waitingSum = waiting.reduce((s, c) => s + c.estimatedCompensation, 0)
  const count = toClaim.length

  return (
    <div className="flex flex-1 flex-col">
      <header className="app-padding flex items-start justify-between gap-3 pt-8">
        <p className="text-[15px] text-muted-foreground">{todayLabel()}</p>
        <button
          className="-mt-3 -mr-2 flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Uppdatera"
        >
          <RefreshCw className="size-[18px]" />
        </button>
      </header>

      <div className="app-padding flex flex-col pt-2 pb-6">
        {count > 0 ? (
          <>
            <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-tight">
              {count === 1 ? "1 resa att kräva" : `${count} resor att kräva`}
            </h1>
            <p className="mt-2 text-[17px] text-muted-foreground">
              Sammanlagt <span className="font-bold text-primary tabular-nums">{formatKr(total)}</span> att hämta
            </p>
            <div className="mt-6 divide-y divide-border overflow-hidden rounded-2xl bg-card">
              {toClaim.map((d) => (
                <ClaimRow key={d.delayId} delay={d} />
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-start gap-4 pt-6 pb-2">
            <span className="animate-scale-in flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Check className="size-8" strokeWidth={2.75} />
            </span>
            <h1 className="text-[40px] leading-[1.05] font-extrabold tracking-tight">Allt krävt.</h1>
            <p className="max-w-[20rem] text-[17px] leading-snug text-muted-foreground">
              Vi säger till när ett nytt tåg blir minst 20 minuter sent.
            </p>
          </div>
        )}

        {answers.length > 0 && (
          <section className="mt-8">
            <SectionTitle>Behöver ditt svar</SectionTitle>
            <button
              onClick={() => go("/app/krav")}
              className="flex w-full items-center gap-3 rounded-2xl bg-card p-4 text-left transition-colors hover:bg-muted/50"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[17px] font-bold text-primary">
                {answers.length}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold">
                  Har du fått {formatKr(answers[0].estimatedCompensation)}?
                </span>
                <span className="block text-[13px] text-muted-foreground">
                  {answers[0].provider} borde ha betalat nu. Svara med ett tryck.
                </span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" />
            </button>
          </section>
        )}

        <section className="mt-8">
          <SectionTitle action={<button onClick={() => go("/app/routes/r1/trips")}>Alla resor</button>}>
            Veckans tåg
          </SectionTitle>
          <WeekTrains />
        </section>

        <section className="mt-8">
          <SectionTitle>Pengar</SectionTitle>
          <WalletCard
            totalReceived={received}
            totalPending={0}
            pendingClaims={[]}
            activeCard={cards[0] ?? null}
            onClaimResolved={() => {}}
          />
          {waiting.length > 0 && (
            <button
              onClick={() => go("/app/krav")}
              className="mt-2 flex w-full items-center justify-between rounded-2xl bg-card px-5 py-4 text-left text-[15px] transition-colors hover:bg-muted/50"
            >
              <span>{waiting.length === 1 ? "1 krav hos tågbolaget" : `${waiting.length} krav hos tågbolaget`}</span>
              <span className="flex items-center gap-1.5 text-muted-foreground tabular-nums">
                ~{formatKr(waitingSum)}
                <ChevronRight className="size-4" />
              </span>
            </button>
          )}
        </section>

        <button
          onClick={() => go("/app/invite")}
          className="mt-8 flex items-center gap-3 rounded-2xl border border-dashed border-input px-4 py-4 text-left transition-colors hover:bg-card"
        >
          <UserPlus className="size-5 shrink-0 text-primary" />
          <span className="flex-1 text-[15px]">
            <span className="font-semibold">Någon du känner sitter på ett sent tåg?</span>{" "}
            <span className="text-muted-foreground">Skicka en länk med just deras tåg.</span>
          </span>
        </button>
      </div>

      {count > 0 && (
        <StickyAction note="Vi fyller i allt. Du godkänner en gång.">
          <button
            onClick={() => go(count === 1 ? `/app/claim/${toClaim[0].delayId}` : "/app/claim-all")}
            className={primaryButton}
          >
            {count === 1 ? `Kräv ${formatKr(total)}` : `Kräv alla ${countWord(count)}, ${formatKr(total)}`}
          </button>
        </StickyAction>
      )}
    </div>
  )
}

const late = (t: Trip) => t.cancelled || (t.delayMinutes ?? 0) >= 20

/**
 * The week's trains, day by day. "Mina avgångar" is the two trains the user rides; "Alla
 * avgångar" is every train on the stretch, which shows whether a late day was bad luck or
 * the whole line.
 */
function WeekTrains() {
  const [mode, setMode] = useState<"mine" | "all">("mine")
  const days = [...new Set(tripLog.trips.map((t) => t.date))].sort()
  const mine = tripLog.trips.filter((t) => t.mine)
  const paid = mine.filter((t) => t.verdict === "paid")
  const sum = paid.reduce((s, t) => s + (t.compensation?.amount ?? 0), 0)
  const all = tripLog.trips.filter((t) => t.final)
  const allLate = all.filter(late)

  return (
    <div className="rounded-2xl bg-card p-4">
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: "mine", label: "Mina avgångar" },
          { value: "all", label: "Alla avgångar" },
        ]}
      />
      <p className="mt-3 text-[15px] text-muted-foreground">
        {mode === "mine" ? (
          <>
            <span className="font-semibold text-foreground">{mine.length} av dina tåg</span>,{" "}
            {paid.length} gav pengar, {formatKr(sum)}.
          </>
        ) : (
          <>
            <span className="font-semibold text-foreground">{all.length} tåg på sträckan</span>,{" "}
            {allLate.length} kom minst 20 min sent.
          </>
        )}
      </p>

      <ul className="mt-3 divide-y divide-border">
        {days.map((date) => {
          const label = new Date(date).toLocaleDateString("sv-SE", { weekday: "short", day: "numeric" })
          const dayTrips = tripLog.trips.filter((t) => t.date === date)
          return (
            <li key={date} className="flex items-center gap-3 py-2.5">
              <span className="w-12 shrink-0 text-[13px] font-semibold text-muted-foreground capitalize">{label}</span>
              {mode === "mine" ? (
                <div className="grid flex-1 grid-cols-2 gap-2">
                  {(["out", "back"] as const).map((dir) => {
                    const t = dayTrips.find((x) => x.mine && x.direction === dir)
                    return <MineChip key={dir} trip={t} direction={dir} />
                  })}
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-1.5">
                  {(["out", "back"] as const).map((dir) => (
                    <div key={dir} className="flex items-center gap-1.5">
                      <span className="w-3 text-[11px] text-muted-foreground">{dir === "out" ? "→" : "←"}</span>
                      <div className="flex flex-1 flex-wrap gap-[3px]" role="img" aria-label={`${dayTrips.filter((t) => t.direction === dir).length} tåg`}>
                        {dayTrips
                          .filter((t) => t.direction === dir)
                          .map((t) => (
                            <span
                              key={t.tripId}
                              title={`${t.departurePlanned} mot ${t.toStation}`}
                              className={cn(
                                "size-2.5 rounded-[3px]",
                                !t.final ? "bg-muted" : late(t) ? (t.mine ? "bg-destructive ring-2 ring-destructive/30" : "bg-destructive/60") : t.mine ? "bg-muted-foreground/60" : "bg-muted-foreground/20"
                              )}
                            />
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {mode === "all" && (
        <p className="mt-1 text-[13px] text-muted-foreground">
          Varje ruta är ett tåg, → mot Stockholm och ← hem. Mörkare rutor är dina avgångar.
        </p>
      )}
    </div>
  )
}

function MineChip({ trip, direction }: { trip?: Trip; direction: "out" | "back" }) {
  if (!trip) return <span className="text-[13px] text-muted-foreground">{direction === "out" ? "→" : "←"} –</span>
  const isLate = late(trip)
  return (
    <span className="flex items-center gap-1.5 text-[13px] tabular-nums">
      <span className="text-muted-foreground">{direction === "out" ? "→" : "←"}</span>
      <span className="font-semibold">{trip.departurePlanned}</span>
      <span
        className={cn(
          "size-2 rounded-full",
          !trip.final ? "bg-muted-foreground/25" : isLate ? "bg-destructive" : trip.verdict === "near" ? "bg-amber-400" : "bg-muted-foreground/40"
        )}
      />
      <span className={cn(isLate ? "font-semibold text-destructive" : "text-muted-foreground")}>
        {trip.cancelled ? "inställt" : !trip.final ? "på väg" : isLate ? `${trip.delayMinutes} min` : "i tid"}
      </span>
    </span>
  )
}
