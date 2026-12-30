import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { createCalendar } from "./calendar"
import { fresh, returning, SAMPLE_PERSON, view, type Screen, type State, type View } from "./state"
import { cardPrice, num, routeKey, type Card, type Commute, type Route, type TrainSource } from "./trains"

const digits = (v = "") => Number.parseInt(v.replace(/\D/g, "")) || 0
const clearCardForm = (d: State) => {
  for (const k of ["nr", "from", "price", "type"]) delete d.form[k]
}

/** Moves a commute to other stations and keeps the hours on the same end. */
function moveCommute(v: View, c: Commute, to: Route): Commute {
  const was = v.dirTo(c)
  const is = v.dirTo(to)
  const hours: Commute["hours"] = {}
  const back = c.hours[was]
  const out = c.hours[(1 - was) as 0 | 1]
  if (back) hours[is] = back
  if (out) hours[(1 - is) as 0 | 1] = out
  return { ...to, hours }
}

/**
 * The state and actions behind the day screens. `change` gives an action a copy of the state to edit.
 * Nothing here talks to the backend yet: sending, saving and codes only change the state.
 */
export function useDaysState(source: TrainSource, start: State) {
  const [s, setS] = useState(start)
  const cal = useMemo(() => createCalendar(source.now), [source])
  const v = useMemo(() => view(source, cal, s), [source, cal, s])

  useEffect(() => {
    if (!s.toast) return
    const n = s.toast.n
    const id = setTimeout(() => setS((p) => (p.toast?.n === n ? { ...p, toast: null } : p)), s.toast.undo ? 8000 : 5000)
    return () => clearTimeout(id)
  }, [s.toast])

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
      const wasPeek = !!d.peek
      Object.assign(d, { screen, back, toast: null, answering: null, peek: null, edit: null, asking: null, open: null, more: false })
      if (wasPeek && d.member) d.sel = see(d).left.at(-1)?.day ?? cal.today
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
      if (!d.cards.length) return goTo(d, "card")
      const uncovered = d.picks.map(w.find).filter((t) => !w.cardFor(t.day)).sort((p, q) => p.day - q.day)[0]
      if (!uncovered) return send(d, [...d.picks])
      const { days, price, a, b } = d.cards.at(-1)!
      d.needDay = uncovered.day
      d.draftCard = { days, price, a, b }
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
      const seen: Commute["hours"] = {}
      for (const t of picked) {
        const h = Math.floor(t.dep / 60)
        const was = seen[t.dir] ?? [h, h + 2]
        seen[t.dir] = [Math.min(was[0], h), Math.max(was[1], h + 2)]
      }
      d.commutes = [{ ...d.route, hours: { ...hours, ...seen } }]
      d.live = d.picks.at(-1) ?? null
      d.member = true
    }
    const look = (d: State, r: Route) => {
      d.peek = { ...r, out: d.peek?.out ?? 3, home: d.peek?.home ?? 21, price: cardPrice(r.a, r.b) }
      Object.assign(d, { toast: null, edit: null, asking: null })
      const w = see(d)
      d.sel = cal.days.filter((x) => w.peekDay(x.i).some((t) => t.pays)).at(-1)?.i ?? cal.today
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
          if (id === "type") Object.assign(d.draftCard, { days: Number(value), price: 0 })
          if (id === "price") d.draftCard.price = digits(value)
          if (id === "type") d.form.price = ""
        }),
      pickDay: (i: number) =>
        change((d) => {
          if (i !== d.sel) Object.assign(d, { way: i > d.sel ? 1 : -1, sel: i, asking: null, more: false, open: null })
        }),
      /** A week scrolled into view: land on its best day. */
      pickWeek: (w: number) =>
        change((d, v) => {
          if (cal.weekOf(d.sel) === w) return
          const best = cal.days
            .filter((x) => !x.future && cal.weekOf(x.i) === w)
            .map((x) => ({ i: x.i, delay: Math.max(0, ...v.lateOn(x.i).map((t) => t.delay)) }))
            .sort((p, q) => q.delay - p.delay)[0]
          Object.assign(d, { way: w > cal.weekOf(d.sel) ? 1 : -1, sel: best.i, asking: null, more: false, open: null })
        }),
      setRoute: (r: Route) =>
        change((d) => {
          Object.assign(d, { route: r, picks: [], tip: null, asking: null, more: false, sel: cal.today - 1 })
          d.draftCard.price = cardPrice(r.a, r.b)
          if (d.entry !== "poster") d.entry = "google"
        }),
      tapTrain: (id: string) =>
        change((d, v) => {
          const t = v.find(id)
          if (d.sent[id] != null || t.operator === "sl") {
            d.open = d.open === id ? null : id
            return
          }
          const on = d.picks.includes(id)
          d.picks = d.picks.filter((p) => !v.same(v.find(p), t))
          d.asking = null
          if (!on) d.picks.push(id)
        }),
      setLateness: (id: string, minutes: number) =>
        change((d) => {
          d.lateness[id] = minutes
          d.asking = null
        }),
      sentToUl: (id: string) =>
        change((d) => {
          d.undo = { sent: { ...d.sent }, picks: [...d.picks] }
          d.sent[id] = cal.today
          d.open = null
          say(d, "Här öppnas UL:s formulär. Vi följer kravet härifrån.", true)
        }),
      collect: () => change((d) => goTo(d, "email")),
      send: () => change(trySend),
      stepBack: () =>
        change((d) => {
          if (!d.draftCard.price) {
            d.draftCard = { days: 30, price: cardPrice(d.route.a, d.route.b) }
            clearCardForm(d)
          }
          const steps: Screen[] = ["email", "who", "card"]
          const i = steps.indexOf(d.screen)
          goTo(d, d.member || i < 1 ? "days" : steps[i - 1], true)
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
          const { days: length, price } = d.draftCard
          const from = cal.fromIso(f.from ?? "") ?? (days.length ? Math.min(...days) : 1)
          d.cards = [{ days: length, price, ...see(d).cardRoute(d.draftCard), from, number: f.nr || "BWTF8E962" }]
          if (!days.length) {
            goTo(d, "profile", true)
            return say(d, "Kortet är sparat")
          }
          if (days.some((i) => !see(d).cardFor(i))) return trySend(d)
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
          d.sel = cal.today - 1
          goTo(d, "days")
          say(d, "Okej, vi kräver inget för idag")
        }),
      otherTrain: () =>
        change((d) => {
          d.sel = cal.today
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
        change((d) => {
          if (d.answering) d.answering = null
          else d.snoozed = true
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
          if (!d.member) d.sel = cal.today - 1
        }),
      keepPeek: () =>
        change((d, v) => {
          if (!d.peek) return
          const hours: Commute["hours"] = {}
          for (const l of v.peekLegs()) hours[l.dir] = [6 + (l.slot >> 1), 8 + (l.slot >> 1)]
          d.commutes.push({ a: d.peek.a, b: d.peek.b, hours })
          goTo(d, "days", true)
          say(d, "Sträckan är med i dina dagar")
        }),
      openCommute: (index: number | null) =>
        change((d, v) => {
          const first = d.commutes[0]
          const extra = { a: first.a, b: first.a === "Knivsta" ? "Uppsala" : "Knivsta" }
          const from = d.screen === "done" ? "done" : "profile"
          goTo(d, "commute")
          d.commute = { index, from, draft: index == null ? { ...extra, hours: v.defaultHours(extra) } : structuredClone(d.commutes[index]) }
        }),
      moveCommute: (r: Route) => change((d, v) => void (d.commute && (d.commute.draft = moveCommute(v, d.commute.draft, r)))),
      setHours: (dir: 0 | 1, end: 0 | 1, value: number) =>
        change((d) => {
          const h = d.commute?.draft.hours[dir]
          if (!h) return
          h[end] = value
          if (h[1] <= h[0]) h[1 - end] = end ? h[1] - 1 : h[0] + 1
        }),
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
          if (d.commutes.some((c, i) => i !== index && routeKey(c.a, c.b) === routeKey(draft.a, draft.b))) return say(d, "Den sträckan har du redan")
          if (index == null) d.commutes.push(draft)
          else d.commutes[index] = draft
          goTo(d, from, true)
          say(d, index == null ? "Sträckan är med i dina dagar" : "Sparat")
        }),
      removeCommute: () =>
        change((d) => {
          if (d.commute?.index != null) d.commutes.splice(d.commute.index, 1)
          goTo(d, "profile", true)
          say(d, "Sträckan är borttagen")
        }),
      /** The card being filled in, or the saved one, changes route. A known 30-day price follows. */
      setCardRoute: (r: Route, saved: boolean) =>
        change((d) => {
          if (saved) {
            Object.assign(d.cards.at(-1)!, r)
            return say(d, "Sparat")
          }
          Object.assign(d.draftCard, r)
          if (d.draftCard.days === 30) {
            d.draftCard.price = cardPrice(r.a, r.b)
            delete d.form.price
          }
        }),
      newCard: () =>
        change((d) => {
          const { days, price, a, b } = d.cards.at(-1)!
          d.draftCard = { days, price, a, b }
          d.needDay = null
          clearCardForm(d)
          d.form.from = cal.iso(see(d).nextCardFrom)
          goTo(d, "nextCard")
        }),
      saveCard: () =>
        change((d, v) => {
          const { days, price } = d.draftCard
          if (!price) return say(d, "Fyll i vad kortet kostade")
          const need = d.needDay
          const typed = cal.fromIso(d.form.from ?? "")
          if (need != null && typed != null && !(need >= typed && need < typed + days)) return say(d, `Kortet måste gälla ${cal.date(need)}`)
          let from = typed ?? need ?? v.nextCardFrom
          // No date given: end the day before the next card starts, if it would otherwise overlap it.
          if (need != null && typed == null) from = Math.min(need, ...d.cards.filter((c) => c.from > need).map((c) => c.from - days))
          const card: Card = { days, price, from, number: d.form.nr || "KMRT4A518", ...v.cardRoute(d.draftCard) }
          d.cards = [...d.cards, card].sort((p, q) => p.from - q.from)
          if (need != null) return trySend(d)
          goTo(d, "cardDetails", true)
          say(d, "Kortet är sparat")
        }),
      removeCard: (index: number) =>
        change((d) => {
          const undo = { cards: structuredClone(d.cards) }
          const [c] = d.cards.splice(index, 1)
          if (!d.cards.length) {
            d.draftCard = { days: c.days, price: c.price, a: c.a, b: c.b }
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
          else if (k === "price" && c && okPrice) c.price = price
          else if (k === "nr" && c) c.number = v
          else if (k === "from" && c) {
            const from = cal.fromIso(v)
            if (from != null) c.from = from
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
    }
  }, [source, cal])

  return { s, v, cal, source, ...actions }
}

export type DaysApi = ReturnType<typeof useDaysState>
export const DaysContext = createContext<DaysApi | null>(null)
export function useDays() {
  const api = useContext(DaysContext)
  if (!api) throw new Error("useDays needs a DaysApp around it")
  return api
}
