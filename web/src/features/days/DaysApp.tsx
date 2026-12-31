import { useState, type ReactNode } from "react"
import { Btn, DayScreen, DayToast, SumBar, TextLink } from "@/ds/day"
import {
  AllScreen, AskScreen, CardDetailsScreen, CardScreen, CommuteScreen, DaysScreen, DoneScreen, EmailScreen, LoginScreen, MoneyScreen, NextCardScreen,
  ProfileScreen, PushScreen, ThanksScreen, TipScreen, WhoScreen,
} from "./screens"
import { startAs, type Entry, type State } from "./state"
import { num, resor, routeKey, type TrainSource } from "./trains"
import { DaysContext, useDaysState, type DaysOptions } from "./use-days"

/**
 * The whole app built around days: pick a day, tap your train, get the money. Every way in
 * (Google, a poster, a tip, a notification) starts here and shares the same screens.
 */
export function DaysApp({ source, entry, start: given, ...options }: { source: TrainSource; entry: Entry; /** Where to start, when it's more than a way in. */ start?: State } & DaysOptions) {
  const [start] = useState(() => given ?? startAs(entry, source))
  const api = useDaysState(source, start, options)
  const { s, v } = api
  const [custom, setCustom] = useState<string | null>(null)

  const got = v.sum(v.paidIds, v.paidKr)
  const since = s.thanks == null ? got : got - s.giftAsked
  const tenth = Math.round(since * 0.1)
  const asksForGift = api.gifts && (s.thanks == null || since >= 200)
  const giftField = custom ?? (tenth ? null : "20")
  const leave = (gift: number) => {
    setCustom(null)
    api.leaveThanks(gift)
  }

  const busy = !!s.busy
  const bar = s.picks.length > 0 && !s.peek && (
    <SumBar
      kr={v.sum(s.picks)}
      note={resor(s.picks.length)}
      busy={busy}
      action={s.busy ?? (!s.member ? "Hämta pengarna" : s.cards.length ? "Kräv pengarna" : "Fortsätt")}
      onAction={s.member ? api.send : api.collect}
    />
  )
  const { share } = api

  const screens: Record<typeof s.screen, [ReactNode, ReactNode?]> = {
    days: [
      <DaysScreen />,
      s.peek
        ? v.noTrains(s.peek) || !v.peekLegs().some((l) => l.dep != null)
          ? null
          : s.member
            ? (
                <>
                  <Btn onClick={share}>Dela med en vän</Btn>
                  {!s.commutes.some((c) => routeKey(c.a, c.b) === routeKey(s.peek!.a, s.peek!.b)) && <TextLink center onClick={api.keepPeek}>Lägg till som min sträcka</TextLink>}
                </>
              )
            : <Btn onClick={api.leavePeek}>Välj dagarna du åkte</Btn>
        : bar,
    ],
    all: [<AllScreen />, bar],
    email: [<EmailScreen />, <Btn busy={busy} onClick={api.next}>{s.busy ?? (s.codeSent ? "Spara och fortsätt" : "Skicka kod")}</Btn>],
    who: [
      <WhoScreen />,
      <>
        <Btn busy={busy} onClick={api.next}>{s.busy ?? "Fortsätt"}</Btn>
        {s.picks.length > 0 && !busy && <TextLink center onClick={api.later}>Fortsätt senare</TextLink>}
      </>,
    ],
    card: [
      <CardScreen />,
      <>
        <Btn busy={busy} onClick={api.next}>{s.busy ?? (s.picks.length ? `Skicka kravet på ${num(v.sum(s.picks))} kr` : "Spara kortet")}</Btn>
        {s.picks.length > 0 && !busy && <TextLink center onClick={api.later}>Jag har inte numret här</TextLink>}
      </>,
    ],
    done: [
      <DoneScreen />,
      <>
        <Btn onClick={() => api.notify(true)}>Ja, säg till</Btn>
        <Btn tone="quiet" onClick={() => api.notify(false)}>Inte nu</Btn>
      </>,
    ],
    push: [<PushScreen />],
    ask: [
      <AskScreen />,
      <>
        <Btn busy={busy} onClick={api.claimLive}>{s.busy ?? `Ja, kräv ${s.live ? v.kr(v.find(s.live)) : 0} kr`}</Btn>
        <div className="grid grid-cols-2 gap-3">
          <Btn tone="quiet" onClick={api.otherTrain}>Annat tåg</Btn>
          <Btn tone="quiet" onClick={api.notOnLive}>Åkte inte</Btn>
        </div>
      </>,
    ],
    money: [<MoneyScreen />],
    thanks: [
      <ThanksScreen gift={tenth} custom={asksForGift ? giftField : null} onCustom={setCustom} />,
      asksForGift ? (
        <>
          <Btn tone="quiet" onClick={() => leave(giftField == null ? tenth : Number.parseInt(giftField.replace(/\D/g, "")) || 0)}>
            {giftField == null ? `Ge ${num(tenth)} kr med Swish` : "Ge med Swish"}
          </Btn>
          <Btn tone="quiet" onClick={() => leave(0)}>{s.thanks == null ? "Inte nu" : "Nej tack"}</Btn>
          {giftField == null && <TextLink center onClick={() => setCustom(String(tenth))}>Annat belopp</TextLink>}
        </>
      ) : (
        <>
          <Btn onClick={() => leave(0)}>Klart</Btn>
          <TextLink center onClick={() => api.go("tip")}>Tipsa någon på tåget</TextLink>
        </>
      ),
    ],
    profile: [<ProfileScreen />],
    commute: [<CommuteScreen />, <Btn onClick={api.saveCommute}>{s.commute?.index == null ? "Lägg till" : "Spara"}</Btn>],
    cardDetails: [<CardDetailsScreen />, <Btn onClick={api.newCard}>Lägg in nästa kort</Btn>],
    nextCard: [<NextCardScreen />, <Btn busy={busy} onClick={api.saveCard}>{s.busy ?? (s.needDay == null ? "Spara kortet" : "Spara och kräv")}</Btn>],
    tip: [<TipScreen />, <Btn onClick={share}>Dela länken</Btn>],
    login: [<LoginScreen />, <Btn busy={busy} onClick={s.codeSent ? api.signIn : api.login}>{s.busy ?? (s.codeSent ? "Logga in" : "Skicka kod")}</Btn>],
  }
  const [content, foot] = screens[s.screen]
  const peeking = s.screen === "days" && !!s.peek

  return (
    <DaysContext.Provider value={api}>
      <DayScreen
        name={peeking ? "peek" : s.screen}
        back={s.back}
        wide={s.screen === "days" && !s.member && !s.peek}
        foot={foot || undefined}
        problem={s.problem && (
          <>
            {s.problem.text}{" "}
            {s.problem.link && (
              <a href={s.problem.link.url} target="_blank" rel="noreferrer" className="underline">
                {s.problem.link.label}
              </a>
            )}
          </>
        )}
        toast={s.toast && <DayToast onUndo={s.toast.undo ? api.undo : undefined}>{s.toast.text}</DayToast>}
      >
        {content}
      </DayScreen>
    </DaysContext.Provider>
  )
}
