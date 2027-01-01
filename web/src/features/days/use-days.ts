import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { createCalendar } from "./calendar"
import { fresh, returning, SAMPLE_PERSON, view, type Screen, type State, type View } from "./state"
import type { DaysBackend } from "./backend"
import { liveActions, saveChanges } from "./live-actions"
import { perFor } from "./account"
import { cardDays, cardPrice, dirTo, ends, num, routeKey, type Card, type Commute, type Route, type Train, type TrainSource } from "./trains"

/** As often as the backend asks Trafikverket. */
const REFRESH_MS = 5 * 60_000

const digits = (v = "") => Number.parseInt(v.replace(/\D/g, "")) || 0
const clearCardForm = (d: State) => {
  for (const k of ["nr", "from", "price", "type"]) delete d.form[k]
}

/** Moves a commute to other stations and keeps the hours on the same end. */
function moveCommute(c: Commute, to: Route): Commute {
  const was = dirTo(c)
  const is = dirTo(to)
  const hours: Commute["hours"] = {}
  const back = c.hours[was]
  const out = c.hours[(1 - was) as 0 | 1]
  if (back) hours[is] = back
  if (out) hours[(1 - is) as 0 | 1] = out
  return { ...to, hours }
}

/** Rough hours around the trips they picked. */
function hoursSeen(trains: Train[]) {
  const seen: Commute["hours"] = {}
  for (const t of trains) {
    const h = Math.floor(t.dep / 60)
    const was = seen[t.dir] ?? [h, h + 2]
    seen[t.dir] = [Math.min(was[0], h), Math.max(was[1], h + 2)]
  }
  return seen
}

export interface DaysOptions {
  /** Saves, signs in and sends for real. Without it everything stays on the screen, as in Storybook. */
  backend?: DaysBackend
  /** Asks for a gift once the money has come. Off until there are more users. */
  gifts?: boolean
}

/**
 * The state and actions behind the day screens. `change` gives an action a copy of the state to edit.
 * On their own they only change the state. With a backend, the ones that send, save or sign in are
 * replaced by `liveActions`.
 */
export function useDaysState(source: TrainSource, start: State, { backend, gifts = false }: DaysOptions = {}) {
  const [store] = useState(() => createStore(start))
  const s = useSyncExternalStore(store.subscribe, store.get)
  const setS = store.update
  const version = useSyncExternalStore(source.live?.subscribe ?? never, source.live?.version ?? zero)
  const cal = useMemo(() => createCalendar(source.now), [source])
  // eslint-disable-next-line react-hooks/exhaustive-deps -- version changes when more trains have arrived
  const v = useMemo(() => view(source, cal, s), [source, cal, s, version])

  const draft = s.commute?.draft
  useEffect(() => {
    source.live?.load([...(s.member ? s.commutes : [s.route]), ...(s.look ? [s.look] : []), ...(s.peek ? [s.peek] : []), ...(draft ? [draft] : [])])
  }, [source, s.member, s.commutes, s.route, s.look, s.peek, draft])

  // Older months are fetched when they are looked at.
  const { first, days: length } = v.month
  useEffect(() => {
    if (!s.member || first >= 0) return
    const from = cal.weekOf(first)
    const weeks = Array.from({ length: cal.weekOf(first + length - 1) - from + 1 }, (_, i) => from + i)
    source.live?.load(s.look ? [s.look] : s.commutes, weeks.filter((w) => w < 0))
  }, [source, cal, s.member, s.commutes, s.look, first, length])

  // The trains keep moving while the app is open, and while it was away.
  useEffect(() => {
    const { live } = source
    if (!live) return
    const again = () => document.visibilityState === "visible" && live.refresh()
    const id = setInterval(again, REFRESH_MS)
    document.addEventListener("visibilitychange", again)
    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", again)
    }
  }, [source])

  // Until they choose a day, show the latest one with something to claim.
  useEffect(() => {
    if (s.touched || s.screen !== "days") return
    let sel: number | undefined
    if (s.member) {
      const older = cal.daysLeft(v.month.first + v.month.days - 1) < 0
      if (older ? v.monthDays.some(v.loading) : v.pending) return
      const picked = s.picks.at(-1)
      sel = older ? v.bestDay(v.month) : picked ? v.find(picked).day : v.openOn()
    } else if (!s.tip) {
      // Whoever comes from a platform looks for the trains they see on the board there.
      if (!s.peek && v.loading(cal.today)) return
      if (!s.peek && v.onDay(cal.today).some((t) => v.worth(t) || v.waits(t))) sel = cal.today
      for (let i = s.peek ? cal.today : cal.today - 1; i >= 0 && sel == null; i--) {
        if (v.loading(i)) return
        if (s.peek ? v.peekDay(i).some((t) => t.pays) : v.lateOn(i).length) sel = i
      }
    }
    setS((p) => ({ ...p, touched: true, sel: sel ?? p.sel, way: -1 }))
  }, [s, v, cal, setS])

  useEffect(() => {
    if (backend && s.signedIn) saveChanges(backend, store)
  }, [backend, store, s.signedIn, s.person, s.cards, s.commutes, s.paid, s.denied])

  useEffect(() => {
    if (!s.toast) return
    const n = s.toast.n
    const id = setTimeout(() => setS((p) => (p.toast?.n === n ? { ...p, toast: null } : p)), s.toast.undo ? 8000 : 5000)
    return () => clearTimeout(id)
  }, [s.toast, setS])

  const actions = useMemo(() => {
    const change = (fn: (d: State, v: View) => void) =>
      setS((p) => {
        const d = structuredClone(p)
        fn(d, view(source, cal, d))
        return d
      })
    const see = (d: State) => view(source, cal, d)
    const say = (d: State, text: string, undo = false) => {
      d.toast = { text, undo, n: (d.toast?.n ?? 0) + 1 }
    }
    const goTo = (d: State, screen: Screen, back = false) => {
      Object.assign(d, { screen, back, toast: null, problem: null, answering: null, peek: null, edit: null, asking: null, open: null, more: false })
      if (screen === "all") {
        const t = see(d).lateOn(d.sel)[0]
        d.segment = t ? t.route + t.dir : null
      }
      if (screen === "login") d.codeSent = false
    }
    const send = (d: State, ids: string[]) => {
      const undo = { sent: { ...d.sent }, picks: [...d.picks] }
      const kr = see(d).sum(ids)
      for (const id of ids) d.sent[id] = cal.today
      d.picks = []
      if (ids.length) d.sel = see(d).find(ids.at(-1)!).day
      goTo(d, "days")
      d.undo = undo
      say(d, `${num(kr)} kr är krävda`, true)
    }
    /** Sends what's picked, or asks for the one thing missing. */
    const trySend = (d: State) => {
      const w = see(d)
      if (!d.person.name || !d.person.swish || !d.person.personalNumber) return goTo(d, "who")
      if (!d.cards.length && !w.locked) return goTo(d, "card")
      const uncovered = d.picks.map(w.find).filter((t) => !w.covered(t)).sort((p, q) => p.day - q.day)[0]
      // With a backend, liveActions sends them once the card is saved.
      if (!uncovered) return backend ? goTo(d, "days") : send(d, [...d.picks])
      askCard(d, uncovered.day, uncovered.route)
    }
    /** Asks for the card they had on a route one day. Filled in like the last one there. */
    const askCard = (d: State, day: number, route: string) => {
      d.needDay = day
      const last = see(d).cardsOn(route).at(-1)
      const [a, b] = ends(route)
      d.draftCard = last ? { days: cardDays(last.days), per: last.per === 10 ? last.per : undefined, price: last.price, a: last.a, b: last.b } : { days: 30, price: cardPrice(a, b), a, b }
      clearCardForm(d)
      goTo(d, "nextCard")
    }
    /** From here on they have an account. Their route is the one they picked, their hours come from the trips. */
    const join = (d: State) => {
      if (d.member) return
      const w = see(d)
      const picked = d.picks.map(w.find)
      const votes = picked.filter((t) => !cal.weekend(t.day)).reduce((n, t) => n + ((t.dep < 720 ? t.from : t.to) === d.route.a ? 1 : -1), 0)
      const hours = w.defaultHours(votes < 0 ? { a: d.route.b, b: d.route.a } : d.route)
      d.commutes = [{ ...d.route, hours: { ...hours, ...hoursSeen(picked) } }]
      d.live = d.picks.at(-1) ?? null
      d.member = true
    }
    const look = (d: State, r: Route) => {
      d.peek = { ...r, price: cardPrice(r.a, r.b) }
      Object.assign(d, { touched: false, toast: null, edit: null, asking: null })
    }
    const thank = (d: State, ids: string[], kr: number) => {
      Object.assign(d, { answering: null, edit: null, toast: null, thanks: kr, screen: "thanks", back: false })
      void ids
    }

    return {
      go: (screen: Screen, back = false) => change((d) => goTo(d, screen, back)),
      set: (patch: Partial<State>) => setS((p) => ({ ...p, ...patch })),
      type: (id: string, value: string) =>
        change((d) => {
          d.form[id] = value
          if (id === "type") Object.assign(d.draftCard, value === "5/30" ? { days: 30, per: 10, price: 0 } : { days: Number(value), per: undefined, price: 0 })
          if (id === "price") d.draftCard.price = digits(value)
          if (id === "type") d.form.price = ""
        }),
      /** Another month scrolled into view: land on its newest day with something in it. */
      pickMonth: (n: number) =>
        change((d, v) => {
          const m = v.months[n]
          if (!m || m === v.month) return
          const sel = v.bestDay(m)
          // An older month's trains are fetched now, and the day is chosen again when they are here.
          Object.assign(d, { way: sel > d.sel ? 1 : -1, sel, touched: m.first >= 0, asking: null, more: false, open: null })
        }),
      /** The calendar shows one of their routes, any other route, or with nothing given all of theirs. */
      lookAt: (r: Route | null) =>
        change((d, v) => {
          const wasLocked = v.locked
          d.look = r
          // What's picked on a route without a card can't be sent together with their own.
          if (wasLocked || see(d).locked) d.picks = d.picks.filter((id) => d.saved[id])
          Object.assign(d, { sel: cal.today, touched: false, asking: null, more: false, open: null, problem: null })
        }),
      pickDay: (i: number) =>
        change((d) => {
          if (i !== d.sel) Object.assign(d, { way: i > d.sel ? 1 : -1, sel: i, touched: true, asking: null, more: false, open: null })
        }),
      /** A week scrolled into view: land on its best day. */
      pickWeek: (w: number) =>
        change((d, v) => {
          if (cal.weekOf(d.sel) === w) return
          const best = cal.days
            .filter((x) => !x.future && cal.weekOf(x.i) === w)
            .map((x) => ({ i: x.i, delay: Math.max(0, ...v.lateOn(x.i).map((t) => t.delay)) }))
            .sort((p, q) => q.delay - p.delay)[0]
          Object.assign(d, { way: w > cal.weekOf(d.sel) ? 1 : -1, sel: best.i, touched: true, asking: null, more: false, open: null })
        }),
      setRoute: (r: Route) =>
        change((d) => {
          Object.assign(d, { route: r, picks: [], tip: null, asking: null, more: false, sel: cal.today - 1, touched: false })
          d.draftCard.price = cardPrice(r.a, r.b)
          if (d.entry !== "poster" && d.entry !== "route") d.entry = "google"
        }),
      tapTrain: (id: string) =>
        change((d, v) => {
          const t = v.find(id)
          d.touched = true
          if (d.sent[id] != null || t.operator === "sl") {
            d.open = d.open === id ? null : id
            return
          }
          const on = d.picks.includes(id)
          // Nothing to claim: it unfolds with the reason.
          if (!on && !v.claimable(t)) {
            d.open = d.open === id ? null : id
            return
          }
          d.picks = d.picks.filter((p) => !v.same(v.find(p), t))
          d.asking = null
          if (!on) d.picks.push(id)
        }),
      /** The card they had when they took a train we can't claim yet, and then the claim. */
      addCardFor: (id: string) =>
        change((d, v) => {
          const t = v.find(id)
          d.picks = [...d.picks.filter((p) => !v.same(v.find(p), t)), id]
          trySend(d)
        }),
      /** The same for a whole day, before they have picked a train. */
      addCardOn: (day: number, route: string) => change((d) => askCard(d, day, route)),
      setLateness: (id: string, minutes: number) =>
        change((d) => {
          d.lateness[id] = minutes
          d.asking = null
        }),
      retry: () => source.live?.retry(),
      openUl: (id: string) =>
        change((d) => {
          d.undo = { sent: { ...d.sent }, picks: [...d.picks] }
          d.sent[id] = cal.today
          d.open = null
          say(d, "Här öppnas UL:s formulär. Vi följer kravet härifrån.", true)
        }),
      sentToUl: (id: string) => change((d) => void (d.sent[id] = cal.today)),
      collect: () => change((d) => goTo(d, "email")),
      send: () => change(trySend),
      /** `to` when the browser says where, otherwise the step before. */
      stepBack: (to?: Screen) =>
        change((d) => {
          if (!d.draftCard.price) {
            d.draftCard = { days: 30, price: cardPrice(d.route.a, d.route.b) }
            clearCardForm(d)
          }
          const steps: Screen[] = ["email", "who", "card"]
          const i = steps.indexOf(d.screen)
          goTo(d, to ?? (d.member || i < 1 || (d.signedIn && i < 2) ? "days" : steps[i - 1]), true)
        }),
      next: () =>
        change((d, v) => {
          const f = d.form
          if (d.screen === "email") {
            if (d.codeSent) return goTo(d, d.person.name ? "card" : "who")
            d.codeSent = true
            d.person.email = f.email || SAMPLE_PERSON.email
            return
          }
          if (d.screen === "who") {
            Object.assign(d.person, {
              name: f.name || SAMPLE_PERSON.name,
              swish: f.swish || SAMPLE_PERSON.swish,
              personalNumber: f.personalNumber || SAMPLE_PERSON.personalNumber,
            })
            return goTo(d, d.cards.length ? "days" : "card")
          }
          if (!d.draftCard.price) return say(d, "Fyll i vad kortet kostade")
          join(d)
          const days = d.picks.map((id) => v.find(id).day)
          const { days: length, per, price } = d.draftCard
          const from = cal.fromIso(f.from ?? "") ?? (days.length ? Math.min(...days) : 1)
          d.cards = [{ id: crypto.randomUUID(), days: length, per, price, ...see(d).cardRoute(d.draftCard), from, number: f.nr || "BWTF8E962" }]
          if (!days.length) {
            goTo(d, "profile", true)
            return say(d, "Kortet är sparat")
          }
          if (d.picks.some((id) => !see(d).covered(v.find(id)))) return trySend(d)
          d.just = { ids: [...d.picks], kr: see(d).sum(d.picks) }
          for (const id of d.picks) d.sent[id] = cal.today
          d.picks = []
          goTo(d, "done")
        }),
      later: () =>
        change((d, v) => {
          join(d)
          d.sel = v.find(d.picks.at(-1)!).day
          goTo(d, "days")
          say(d, "Sparat. Fortsätt när du vill.")
        }),
      notify: (on: boolean) =>
        change((d, v) => {
          d.notify = on
          if (d.just) d.sel = v.find(d.just.ids.at(-1)!).day
          goTo(d, "days")
          if (on) say(d, "Vi säger till nästa gång")
        }),
      claimLive: () => change((d) => d.live && send(d, [d.live])),
      notOnLive: () =>
        change((d) => {
          if (d.live) d.skipped[d.live] = true
          goTo(d, "days")
          say(d, "Okej, vi kräver inget för den resan")
        }),
      otherTrain: () =>
        change((d, v) => {
          if (d.live) d.sel = v.find(d.live).day
          goTo(d, "days")
        }),
      undo: () =>
        change((d) => {
          Object.assign(d, d.undo, { undo: null, toast: null })
        }),
      confirmPaid: () =>
        change((d, v) => {
          const ids = v.due
          const kr = v.sum(ids)
          for (const id of ids) d.paid[id] = v.kr(v.find(id))
          thank(d, ids, kr)
        }),
      savePaid: (value: string) =>
        change((d, v) => {
          const total = digits(value)
          let rest = total
          v.due.forEach((id, i, all) => {
            const part = i === all.length - 1 ? rest : Math.min(rest, v.kr(v.find(id)))
            d.paid[id] = part
            rest -= part
          })
          thank(d, v.due, total)
        }),
      notYet: () =>
        change((d, v) => {
          for (const id of v.due) d.snoozed[id] = true
          d.answering = null
          say(d, "Vi frågar igen om en vecka")
        }),
      denied: () =>
        change((d, v) => {
          for (const id of v.due) d.denied[id] = true
          d.answering = null
          say(d, "Sparat")
        }),
      leaveThanks: (gift: number) =>
        change((d, v) => {
          const got = v.sum(v.paidIds, v.paidKr)
          const fromProfile = d.thanks == null
          if (gift || got - d.giftAsked >= 200) d.giftAsked = got
          d.thanks = null
          goTo(d, fromProfile && !gift ? "profile" : "days", fromProfile && !gift)
          if (gift) say(d, `Tack! Här öppnas Swish med ${num(gift)} kr.`)
        }),
      look: (r: Route) => change((d) => look(d, r)),
      lookAtMine: () =>
        change((d) => {
          d.peek = null
          look(d, d.route)
        }),
      setPeek: (patch: Partial<NonNullable<State["peek"]>>) => change((d) => void (d.peek && Object.assign(d.peek, patch))),
      leavePeek: () =>
        change((d) => {
          const p = d.peek
          if (!d.member && p && routeKey(p.a, p.b) !== routeKey(d.route.a, d.route.b)) {
            Object.assign(d, { route: { a: p.a, b: p.b }, picks: [], tip: null, entry: "google" })
            d.draftCard.price = cardPrice(p.a, p.b)
          }
          goTo(d, "days", true)
          d.sel = cal.today - 1
        }),
      openCommute: (index: number | null) =>
        change((d, v) => {
          const first = d.commutes[0]
          const extra = { a: first.a, b: first.a === "Knivsta" ? "Uppsala" : "Knivsta" }
          const from = d.screen === "done" || d.screen === "days" ? d.screen : "profile"
          goTo(d, "commute")
          d.commute = { index, from, draft: index == null ? { ...extra, hours: v.defaultHours(extra) } : structuredClone(d.commutes[index]) }
        }),
      moveCommute: (r: Route) => change((d) => void (d.commute && (d.commute.draft = moveCommute(d.commute.draft, r)))),
      setHours: (dir: 0 | 1, hours: [number, number]) => change((d) => void (d.commute && (d.commute.draft.hours[dir] = hours))),
      toggleHours: (dir: 0 | 1) =>
        change((d, v) => {
          if (!d.commute) return
          const { draft } = d.commute
          if (draft.hours[dir]) delete draft.hours[dir]
          else draft.hours[dir] = v.defaultHours(draft)[dir]
        }),
      saveCommute: () =>
        change((d, v) => {
          if (!d.commute) return
          const { index, draft, from } = d.commute
          if (v.noTrains(draft)) return say(d, "Välj två andra stationer")
          if (!draft.hours[0] && !draft.hours[1]) return say(d, "Välj minst en riktning")
          if (d.commutes.some((c, i) => i !== index && routeKey(c.a, c.b) === routeKey(draft.a, draft.b))) return say(d, "Den sträckan har du redan")
          if (index == null) d.commutes.push(draft)
          else d.commutes[index] = draft
          Object.assign(d, { look: null, touched: false })
          goTo(d, from, true)
          say(d, index == null ? "Sträckan är med i dina dagar" : "Sparat")
        }),
      removeCommute: () =>
        change((d) => {
          if (d.commute?.index != null) d.commutes.splice(d.commute.index, 1)
          Object.assign(d, { look: null, touched: false })
          goTo(d, d.commute?.from ?? "profile", true)
          say(d, "Sträckan är borttagen")
        }),
      /** The card being filled in, or the saved one, changes route. A known 30-day price follows. */
      setCardRoute: (r: Route, saved: boolean) =>
        change((d) => {
          if (saved) {
            const card = d.cards.at(-1)!
            Object.assign(card, r)
            delete card.anywhere
            return say(d, "Sparat")
          }
          Object.assign(d.draftCard, r)
          if (d.draftCard.days === 30 && !d.draftCard.per) {
            d.draftCard.price = cardPrice(r.a, r.b)
            delete d.form.price
          }
        }),
      newCard: () =>
        change((d) => {
          const { days, per, price, a, b } = d.cards.at(-1)!
          d.draftCard = { days: cardDays(days), per: per === 10 ? per : undefined, price, a, b }
          d.needDay = null
          clearCardForm(d)
          d.form.from = cal.iso(see(d).nextCardFrom)
          goTo(d, "nextCard")
        }),
      saveCard: () =>
        change((d, v) => {
          const { days, per, price } = d.draftCard
          if (!price) return say(d, "Fyll i vad kortet kostade")
          const need = d.needDay
          const typed = cal.fromIso(d.form.from ?? "")
          if (need != null && typed != null && !(need >= typed && need < typed + days)) return say(d, `Kortet måste gälla ${cal.date(need)}`)
          let from = typed ?? need ?? v.nextCardFrom
          // No date given: end the day before the next card starts, if it would otherwise overlap it.
          if (need != null && typed == null) from = Math.min(need, ...d.cards.filter((c) => c.from > need).map((c) => c.from - days))
          const card: Card = { id: crypto.randomUUID(), days, per: perFor({ days, per }, cal.iso(from)), price, from, number: d.form.nr || "KMRT4A518", ...v.cardRoute(d.draftCard) }
          d.cards = [...d.cards, card].sort((p, q) => p.from - q.from)
          // A card for a route they were only looking at makes it one of theirs.
          if (v.locked && v.foreign) d.commutes.push({ ...d.look!, hours: { ...v.defaultHours(d.look!), ...hoursSeen(d.picks.map(v.find)) } })
          if (v.cardClaims) return trySend(d)
          if (need != null) {
            d.sel = need
            goTo(d, "days", true)
            return say(d, "Kortet är sparat")
          }
          goTo(d, "cardDetails", true)
          say(d, "Kortet är sparat")
        }),
      removeCard: (index: number) =>
        change((d) => {
          const undo = { cards: structuredClone(d.cards) }
          const [c] = d.cards.splice(index, 1)
          if (!d.cards.length) {
            d.draftCard = { days: cardDays(c.days), per: c.per === 10 ? c.per : undefined, price: c.price, a: c.a, b: c.b }
            goTo(d, "profile", true)
          }
          d.undo = undo
          say(d, "Kortet är borttaget", true)
        }),
      /** Saves the row being edited. */
      save: (value: string) =>
        change((d) => {
          const v = value.trim()
          const k = d.edit
          d.edit = null
          if (!v) return
          const price = digits(v)
          const okPrice = price > 0 && price < 60000
          const c = d.cards.at(-1)
          if (k === "peekPrice" && d.peek && okPrice) d.peek.price = price
          else if (k === "price" && c && okPrice) {
            Object.assign(c, { price, guessed: false })
            // Claims still waiting are worked out again. Answered ones keep what they were.
            for (const id of Object.keys(d.amounts)) if (d.paid[id] == null && !d.denied[id]) delete d.amounts[id]
          }
          else if (k === "nr" && c) c.number = v
          else if (k === "from" && c) {
            const from = cal.fromIso(v)
            if (from != null) Object.assign(c, { from, per: perFor(c, v) })
            d.cards.sort((p, q) => p.from - q.from)
          } else if (k === "name" || k === "swish" || k === "personalNumber") d.person[k] = v
          say(d, "Sparat")
        }),
      login: () =>
        change((d) => {
          if (!d.codeSent) d.codeSent = true
        }),
      say: (text: string) => change((d) => say(d, text)),
      logOut: () => setS(fresh(cal)),
      /** Signs in as someone with a month behind them. */
      signIn: () => setS(returning(source)),
      setNotify: (on: boolean) => change((d) => void (d.notify = on)),
      share: () => change((d) => say(d, "Här öppnas telefonens delning")),
      core: { change, see, say, goTo, join },
    }
  }, [source, cal, setS, backend])

  const live = useMemo(() => (backend ? liveActions(backend, store, cal, actions) : null), [backend, store, cal, actions])
  return { s, v, cal, source, live: !!backend, gifts, ...actions, ...live }
}

const never = () => () => {}
const zero = () => 0

export interface Store {
  get(): State
  update(next: State | ((s: State) => State)): void
  subscribe(fn: () => void): () => void
}

/** The state outside React, so an action can read it again after waiting for the backend. */
function createStore(start: State): Store {
  let state = start
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    update(next) {
      state = typeof next === "function" ? next(state) : next
      listeners.forEach((fn) => fn())
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}

export type DaysApi = ReturnType<typeof useDaysState>
export const DaysContext = createContext<DaysApi | null>(null)
export function useDays() {
  const api = useContext(DaysContext)
  if (!api) throw new Error("useDays needs a DaysApp around it")
  return api
}
