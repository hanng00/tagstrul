import type { CSSProperties } from "react"
import { Arrow, Btn, Choices, Heading, Segments, Select, StatusIcon, Text, TextLink, TrainInfo, TrainRow, UsualIcon } from "@/ds/day"
import { needsAllRoutes, num, share, type Train } from "./trains"
import { useDays } from "./use-days"

/** One train: tap to pick it, and it unfolds with why it was late. */
function TrainItem({ t, arrow }: { t: Train; arrow?: boolean }) {
  const { s, v, live, tapTrain, set, setLateness, openUl, sentToUl } = useDays()
  const sent = s.sent[t.id] != null
  const picked = s.picks.includes(t.id)
  const byHand = t.operator === "sl"
  const asking = s.asking === t.id
  const tone = sent ? "past" : v.claimable(t) ? "open" : v.worth(t) ? "gone" : "quiet"
  const said = s.lateness[t.id]
  const minutes = v.minutes(t)

  const detail = [
    `${t.number}${arrow ? ` mot ${t.to}` : ""}.`,
    needsAllRoutes(t) && !sent && "Här gäller bara Movingo Alla sträckor på SJ.",
    byHand && (asking ? "Skickade du kravet hos UL?" : "UL betalar, men kravet skickar du själv hos dem."),
    t.cancelled && !sent && (said ? `Du kom fram minst ${said} min senare.` : t.next ? `Vi räknar med att du tog ${t.next.time}, framme ${t.next.arrival}.` : "Det gick inget mer tåg den dagen."),
  ].filter(Boolean).join(" ")

  return (
    <TrainRow
      time={t.time}
      to={arrow ? (v.pointsLeft(t) ? "left" : "right") : undefined}
      toName={t.to}
      usual={s.member && !v.locked && v.usual(t)}
      delay={minutes}
      cancelled={t.cancelled}
      plannedArrival={t.plannedArrival}
      arrival={t.arrival}
      next={t.next?.time}
      atLeast={said}
      tone={tone}
      kr={sent ? v.paidKr(t) : v.kr(t)}
      picked={picked}
      status={sent ? v.status(t.id) : undefined}
      open={picked || s.open === t.id}
      onClick={tone === "gone" ? undefined : () => tapTrain(t.id)}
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

/** What has happened to the day's claims, so nobody wonders if it's done already. */
function DayStatus() {
  const { s, v } = useDays()
  const sent = v.sentIds.map(v.find).filter((t) => t.day === s.sel)
  const kinds = [
    { status: "paid", word: "betalt", trains: sent.filter((t) => s.paid[t.id] != null) },
    { status: "sent", word: "krävt", trains: sent.filter((t) => s.paid[t.id] == null && !s.denied[t.id]) },
    { status: "denied", word: "fick nej", trains: sent.filter((t) => s.denied[t.id]) },
  ] as const
  return (
    <span className="flex gap-3">
      {kinds.map(
        (k) =>
          k.trains.length > 0 && (
            <span key={k.status} className="t-status" data-status={k.status}>
              <StatusIcon status={k.status} /> {num(k.trains.reduce((n, t) => n + v.paidKr(t), 0))} kr {k.word}
            </span>
          ),
      )}
    </span>
  )
}

function TrainList({ trains }: { trains: Train[] }) {
  const { v } = useDays()
  const groups = useGroups(trains)
  // One stretch: an arrow on each row is enough. Several need their names.
  if (v.shown.length < 2) {
    const tipFirst = [...trains].sort((p, q) => Number(q === v.tip) - Number(p === v.tip))
    return tipFirst.map((t) => <TrainItem key={t.id} t={t} arrow />)
  }
  return groups.map((g) => (
    <div key={g.key}>
      <h3 className="t-direction">
        {g.trains[0].from} <Arrow to="right" /> {g.trains[0].to}
      </h3>
      {g.trains.map((t) => (
        <TrainItem key={t.id} t={t} />
      ))}
    </div>
  ))
}

export function DayPanel() {
  const { s, v, cal, set, go, retry } = useDays()
  const all = v.onDay(s.sel)
  const always = (t: Train) => s.sent[t.id] != null || s.picks.includes(t.id) || v.tip === t
  const mine = all.filter((t) => always(t) || (v.worth(t) && v.inHours(t)))
  const others = all.filter((t) => v.worth(t) && !mine.includes(t))

  const only = v.shown.length === 1 && v.shown[0]
  if ((!s.member || v.locked) && only && v.noTrains(only))
    return (
      <section className="mt-6">
        <Heading>Inga direkttåg här</Heading>
        <Text>Välj den del av resan där tåget blev sent.</Text>
      </section>
    )

  const open = mine.filter((t) => s.sent[t.id] == null)
  const own = s.member && !v.locked
  const left = cal.daysLeft(s.sel)
  const usual = own ? "på dina tider" : "i rusningen"
  // Nothing at their own hours: show the rest at once, instead of an empty day.
  const showOthers = others.length > 0 && (s.more || !mine.length)
  const lead = v.loading(s.sel) ? "Hämtar tågen…"
    : v.failed(s.sel) ? "Vi når inte tågdatan just nu."
    : left < 0 ? (open.length || others.length ? "Man kan kräva i 30 dagar." : all.length ? "Inget tåg var 20 minuter sent." : "Vi har inga tåg sparade från den dagen.")
    : open.length ? `Sena tåg ${usual}.${v.locked ? "" : " Åkte du med?"}`
    : mine.length ? null
    : others.length ? `Inget sent tåg ${usual}.`
    : all.length ? "Inget tåg var 20 minuter sent."
    : s.sel === cal.today ? "Inga tåg har gått än."
    : "Vi saknar tåg för den dagen."
  return (
    <section key={s.sel} className="t-arrive mt-5" data-locked={v.locked || undefined} style={{ "--way": s.way } as CSSProperties} aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <Heading>{cal.near(s.sel)}</Heading>
        <DayStatus />
      </div>
      {lead && (
        <p className="t-why">
          {own && left >= 0 && open.length > 0 && <UsualIcon />}
          <span>
            {lead}
            {left >= 0 && left < 8 && (open.length > 0 || others.length > 0) && <b className="t-strong"> {left > 1 ? `${left} dagar kvar.` : left ? "Går ut imorgon." : "Sista dagen."}</b>}
          </span>
        </p>
      )}
      <TrainList trains={mine} />
      {others.length > 0 &&
        (showOthers ? (
          <>
            <p className="t-why mt-3">
              <StatusIcon status="other" /> Andra tider
            </p>
            <TrainList trains={others} />
          </>
        ) : (
          <button className="t-why" onClick={() => set({ more: true })}>
            <StatusIcon status="other" /> {others.length === 1 ? "1 sent tåg" : `${others.length} sena tåg`} på andra tider
            <i className="t-chevron" />
          </button>
        ))}
      {v.failed(s.sel) ? <TextLink onClick={retry}>Försök igen</TextLink> : !v.loading(s.sel) && all.length > 0 && <TextLink onClick={() => go("all")}>Alla tåg den dagen</TextLink>}
    </section>
  )
}

/** Every departure that day, on time or not. */
export function AllTrains() {
  const { s, v, set } = useDays()
  const groups = useGroups(v.onDay(s.sel))
  const g = groups.find((x) => x.key === s.segment) ?? groups[0]
  if (!g) return <Text className="mt-5">Inga tåg den dagen.</Text>
  const usual = s.member && !v.locked && g.trains.some(v.usual)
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
      {usual && (
        <p className="t-why mt-2">
          <UsualIcon /> På dina tider
        </p>
      )}
      {g.trains.map((t) => (
        <TrainItem key={t.id} t={t} />
      ))}
    </div>
  )
}
