import type { CSSProperties } from "react"
import { Arrow, Btn, Choices, Direction, Heading, Segments, Select, Text, TextLink, TrainInfo, TrainRow } from "@/ds/day"
import { share, type Train } from "./trains"
import { useDays } from "./use-days"

/** One train: tap to pick it, and it unfolds with why it was late. */
function TrainItem({ t }: { t: Train }) {
  const { s, v, live, tapTrain, set, setLateness, openUl, sentToUl } = useDays()
  const sent = s.sent[t.id] != null
  const picked = s.picks.includes(t.id)
  const byHand = t.operator === "sl"
  const asking = s.asking === t.id
  const tone = sent ? "past" : v.claimable(t) ? "open" : "quiet"
  const said = s.lateness[t.id]
  const minutes = v.minutes(t)

  const detail = [
    `${t.number}.`,
    byHand && (asking ? "Skickade du kravet hos UL?" : "UL betalar, men kravet skickar du själv hos dem."),
    t.cancelled && !sent && (said ? `Du kom fram minst ${said} min senare.` : t.next ? `Vi räknar med att du tog ${t.next.time}, framme ${t.next.arrival}.` : "Det gick inget mer tåg den dagen."),
  ].filter(Boolean).join(" ")

  return (
    <TrainRow
      time={t.time}
      delay={minutes}
      cancelled={t.cancelled}
      plannedArrival={t.plannedArrival}
      arrival={t.arrival}
      next={t.next?.time}
      atLeast={said}
      tone={tone}
      kr={sent ? v.paidKr(t) : v.kr(t)}
      picked={picked}
      status={s.denied[t.id] ? "Fick nej" : s.paid[t.id] != null ? "Betalt" : "På väg"}
      open={picked || s.open === t.id}
      onClick={() => tapTrain(t.id)}
    >
      {tone !== "quiet" &&
        (asking && !byHand ? (
          <>
            <b>Hur mycket senare kom du fram?</b>
            <Choices
              value={minutes >= 60 ? 60 : minutes >= 40 ? 40 : 20}
              onChange={(m) => setLateness(t.id, m)}
              options={[20, 40, 60].map((m) => ({ value: m, label: `${m} min`, note: `${Math.round(v.dayPrice(t.day) * share(m))} kr` }))}
            />
          </>
        ) : (
          <TrainInfo
            reason={t.reason ?? "Ingen orsak angiven"}
            action={
              sent ? undefined : byHand ? (
                asking ? (
                  <Btn size="sm" busy={!!s.busy} onClick={() => sentToUl(t.id)}>
                    Jag har skickat
                  </Btn>
                ) : (
                  <Btn size="sm" onClick={() => openUl(t.id)}>
                    {live ? "Öppna UL:s formulär" : "Till UL"}
                  </Btn>
                )
              ) : t.cancelled ? (
                <TextLink onClick={() => set({ asking: t.id })}>Ändra</TextLink>
              ) : undefined
            }
          >
            {detail}
          </TrainInfo>
        ))}
    </TrainRow>
  )
}

/** A day's trains by direction, in time order. */
function useGroups(list: Train[]) {
  const { v } = useDays()
  const groups: { key: string; left: boolean; trains: Train[] }[] = []
  for (const t of list) {
    const key = t.route + t.dir
    const g = groups.find((x) => x.key === key)
    if (g) g.trains.push(t)
    else groups.push({ key, left: v.pointsLeft(t), trains: [t] })
  }
  const hasTip = (g: (typeof groups)[number]) => g.trains.some((t) => t === v.tip)
  return groups.sort((p, q) => Number(hasTip(q)) - Number(hasTip(p)) || Number(p.left) - Number(q.left))
}

export function DayPanel() {
  const { s, v, cal, set, go, retry } = useDays()
  const all = v.onDay(s.sel)
  const always = (t: Train) => s.sent[t.id] != null || s.picks.includes(t.id) || v.tip === t
  const shown = all.filter((t) => always(t) || (v.claimable(t) && (s.more || v.inHours(t))))
  const rest = all.filter((t) => v.claimable(t) && !shown.includes(t)).length
  const groups = useGroups(shown)
  const several = s.member && s.commutes.length > 1

  if (!s.member && v.noTrains(s.route))
    return (
      <section className="mt-6">
        <Heading>Inga direkttåg här</Heading>
        <Text>Välj den del av resan där tåget blev sent.</Text>
      </section>
    )

  const open = shown.filter((t) => s.sent[t.id] == null)
  const left = cal.daysLeft(s.sel)
  const lead = open.length
    ? open.length > 1 ? "Åkte du med något av tågen?" : "Åkte du med tåget?"
    : v.loading(s.sel) ? "Hämtar tågen…"
    : v.failed(s.sel) ? "Vi når inte tågdatan just nu."
    : shown.length ? "Den här dagen är klar."
    : rest ? (s.member ? "Inget sent tåg på dina vanliga tider." : "Inget sent tåg i rusningen.")
    : all.length ? "Inget tåg var 20 minuter sent."
    : s.sel === cal.today ? "Inga tåg har gått än."
    : "Vi saknar tåg för den dagen."
  return (
    <section key={s.sel} className="t-arrive mt-6" style={{ "--way": s.way } as CSSProperties} aria-live="polite">
      <Heading>{cal.near(s.sel)}</Heading>
      <Text>
        {lead}
        {left < 8 && (open.length > 0 || rest > 0) && <b className="t-strong"> {left > 1 ? `${left} dagar kvar att kräva.` : left ? "Går ut imorgon." : "Sista dagen att kräva."}</b>}
      </Text>
      {groups.map((g) => (
        <div key={g.key}>
          {several ? (
            <h3 className="t-direction">
              {g.trains[0].from} <Arrow to="right" /> {g.trains[0].to}
            </h3>
          ) : (
            <Direction to={g.left ? "left" : "right"}>{g.trains[0].to}</Direction>
          )}
          {g.trains.map((t) => (
            <TrainItem key={t.id} t={t} />
          ))}
        </div>
      ))}
      {v.failed(s.sel) ? (
        <TextLink onClick={retry}>Försök igen</TextLink>
      ) : v.loading(s.sel) || !all.length ? null : rest ? (
        <TextLink onClick={() => set({ more: true })}>{rest === 1 ? "1 sent tåg på en annan tid" : `${rest} sena tåg på andra tider`}</TextLink>
      ) : (
        <TextLink onClick={() => go("all")}>Alla tåg den dagen</TextLink>
      )}
    </section>
  )
}

/** Every departure that day, on time or not. */
export function AllTrains() {
  const { s, v, set } = useDays()
  const groups = useGroups(v.onDay(s.sel))
  const g = groups.find((x) => x.key === s.segment) ?? groups[0]
  if (!g) return <Text className="mt-5">Inga tåg den dagen.</Text>
  return (
    <div className="mt-5">
      {groups.length > 2 ? (
        <Select label="Riktning" value={g.key} onChange={(segment) => set({ segment })} options={groups.map((x) => ({ value: x.key, label: `${x.trains[0].from} till ${x.trains[0].to}` }))} />
      ) : (
        <Segments
          value={g.key}
          onChange={(segment) => set({ segment, asking: null })}
          options={groups.map((x) => ({
            value: x.key,
            label: (
              <>
                <Arrow to={x.left ? "left" : "right"} /> {x.trains[0].to}
              </>
            ),
          }))}
        />
      )}
      {g.trains.map((t) => (
        <TrainItem key={t.id} t={t} />
      ))}
    </div>
  )
}
