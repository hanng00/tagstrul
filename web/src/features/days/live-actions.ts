import { claimProviderFor } from "@/lib/claim-provider"
import { ApiError } from "@/lib/api-client"
import { validatePersonnummer } from "@/lib/personnummer"
import { perFor, type Account } from "./account"
import type { DaysBackend, Kept } from "./backend"
import type { Calendar } from "./calendar"
import { fresh, type State, type View } from "./state"
import { num, PAYER, type Train } from "./trains"
import type { Store } from "./use-days"

const keptOf = ({ person, cards, commutes, paid, denied }: State): Kept => ({ person, cards, commutes, paid, denied })

/** Saves what changed. If that fails, the screens go back to what is saved, and say so. */
export function saveChanges(backend: DaysBackend, store: Store) {
  const s = store.get()
  backend.save(keptOf(s), s.claimIds).catch(() => {
    const kept = structuredClone(backend.kept())
    store.update((p) => ({ ...p, ...kept, commutes: kept.commutes.length ? kept.commutes : p.commutes, toast: { text: "Det gick inte att spara. Försök igen.", n: (p.toast?.n ?? 0) + 1 } }))
  })
}

/** Fills the state with what the backend has saved. Trips picked before signing in stay picked. */
export function signedInAs(d: State, a: Account, source: { find(id: string): Train; same(p: Train, q: Train): boolean }) {
  const { find, same } = source
  Object.assign(d, structuredClone({
    signedIn: true, person: a.person, sent: a.sent, paid: a.paid, denied: a.denied, claimIds: a.claimIds, amounts: a.amounts, saved: a.saved, skipped: a.skipped, snoozed: a.snoozed, notify: a.notify,
  }))
  d.lateness = { ...a.lateness, ...d.lateness }
  const taken = Object.keys(a.sent).map((id) => a.trains.get(id)!)
  const picks = d.picks.map(find).filter((t) => !taken.some((q) => same(q, t)))
  for (const id of Object.keys(a.saved)) {
    const t = a.trains.get(id)!
    if (id !== a.asked && ![...picks, ...taken].some((q) => same(q, t))) picks.push(t)
  }
  d.picks = picks.map((t) => t.id)
  if (a.known) {
    d.member = true
    d.commutes = structuredClone(a.commutes)
    d.cards = structuredClone(a.cards)
  }
  if (a.asked) d.live = a.asked
}

interface Core {
  change(fn: (d: State, v: View) => void): void
  see(d: State): View
  say(d: State, text: string, undo?: boolean): void
  goTo(d: State, screen: State["screen"], back?: boolean): void
  join(d: State): void
}

const digits = (v = "") => v.replace(/\D/g, "")
const CARD_NUMBER = /^[A-Za-z0-9]{9,10}$/

/** The actions that send, save or sign in, for real. The rest are the same as in Storybook. */
export function liveActions(
  backend: DaysBackend,
  store: Store,
  cal: Calendar,
  base: { core: Core; tapTrain(id: string): void; notYet(): void; notOnLive(): void; next(): void; send(): void; save(value: string): void; saveCard(): void },
) {
  const { change, see, say, goTo, join } = base.core
  const now = () => store.get()

  const run = async (busy: string, task: () => Promise<void>, failed: string) => {
    if (now().busy) return
    change((d) => void Object.assign(d, { busy, problem: null, toast: null }))
    try {
      await task()
    } catch (e) {
      console.error(e)
      change((d) => void (d.problem = { text: failed }))
    } finally {
      change((d) => void (d.busy = null))
    }
  }

  /** Why a claim didn't go through, and what they can do about it. */
  const refusal = (t: Train, e: unknown): NonNullable<State["problem"]> => {
    const who = PAYER[t.operator]
    const said = e instanceof ApiError ? e.message : ""
    const { manualClaimUrl } = claimProviderFor(t.operator)
    const link = { label: `Kräv själv hos ${who}`, url: manualClaimUrl }
    const trip = `${cal.name(t.day).toLowerCase()} ${t.time}`
    if (/not eligible|already claimed/i.test(said)) return { text: `${who} säger att resan ${trip} redan är krävd eller inte ger pengar tillbaka.${t.day === cal.today ? " De kanske inte har fått in dagens tåg än, så försök igen imorgon." : ""}`, link }
    // Messages with a code are written for people, in Swedish.
    if (e instanceof ApiError && e.code !== "UNKNOWN") return { text: `${said} Resan ${trip} är inte krävd än.`, link }
    return { text: `${who} tog inte emot kravet för ${trip}. Resan är sparad, så försök igen om en stund.`, link }
  }

  /** Files one claim at a time, and keeps the ones that didn't go through picked. */
  const claimAll = async (ids: string[]) => {
    const s = now()
    await backend.save(keptOf(s), s.claimIds, true)
    const done: string[] = []
    let problem: State["problem"] = null
    for (const id of ids) {
      const t = see(now()).find(id)
      if (ids.length > 1) change((d) => void (d.busy = `Skickar ${done.length + 1} av ${ids.length}…`))
      try {
        const { claimId } = await backend.claim(t, now().person, t.cancelled ? now().lateness[id] : undefined)
        change((d, v) => {
          d.amounts[id] = v.kr(t)
          d.sent[id] = cal.today
          if (claimId) d.claimIds[id] = claimId
          delete d.saved[id]
          d.picks = d.picks.filter((p) => p !== id)
        })
        done.push(id)
      } catch (e) {
        console.error(e)
        problem ??= refusal(t, e)
      }
    }
    return { done, problem }
  }

  /** Claims from the days screen, or from a notification. */
  const claimAndStay = (ids: string[]) =>
    run("Skickar…", async () => {
      const { done, problem } = await claimAll(ids)
      change((d) => {
        if (done.length) {
          const v = see(d)
          d.sel = v.find(done.at(-1)!).day
          goTo(d, "days")
          say(d, `${num(v.sum(done))} kr är krävda`)
        }
        d.problem = problem
      })
    }, "Det gick inte att skicka just nu. Inget är krävt, så försök igen om en stund.")

  /** Keeps the picked trips for next time. */
  const savePicks = async () => {
    for (const id of now().picks) {
      if (now().saved[id]) continue
      const delayId = await backend.ride(see(now()).find(id), now().lateness[id])
      change((d) => void (d.picks.includes(id) && (d.saved[id] = delayId)))
    }
  }
  const savePicksQuietly = () => void savePicks().catch(console.error)

  const signIn = async (after: (d: State) => void) => {
    const code = digits(now().form.code)
    if (code.length < 6) return change((d) => say(d, "Skriv koden från mejlet"))
    await run("Loggar in…", async () => {
      const account = await backend.verify(code)
      change((d) => {
        delete d.form.code
        if (!account) return say(d, "Kontot är klart. Vi har mejlat en ny kod.")
        d.codeSent = false
        signedInAs(d, account, { find: (id) => see(d).find(id) ?? account.trains.get(id)!, same: see(d).same })
        after(d)
      })
      if (account) savePicksQuietly()
    }, "Koden stämmer inte, eller har gått ut. Försök igen.")
  }
  const sendCode = async () => {
    const email = (now().form.email ?? "").trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) return change((d) => say(d, "Fyll i din mejladress"))
    await run("Skickar kod…", async () => {
      await backend.sendCode(email)
      change((d) => {
        d.codeSent = true
        d.person.email = email
      })
    }, "Det gick inte att skicka koden. Kolla adressen och försök igen.")
  }

  /** What's wrong with the card being filled in, if anything. */
  const cardError = (s: State) => {
    if (!CARD_NUMBER.test((s.form.nr ?? "").trim())) return "Kortnumret är 9 eller 10 tecken"
    if (cal.fromIso(s.form.from ?? "") == null) return "Fyll i kortets första dag"
    if (s.draftCard.price < 100 || s.draftCard.price > 100_000) return "Fyll i vad hela kortet kostade"
    return null
  }
  const personError = (name: string, personalNumber: string, swish: string) =>
    !name.trim().includes(" ") ? "Fyll i både för- och efternamn"
    : !validatePersonnummer(personalNumber).valid ? "Personnumret stämmer inte"
    : digits(swish).length < 10 ? "Fyll i ditt Swish-nummer"
    : null
  const complete = (s: State) => !personError(s.person.name, s.person.personalNumber, s.person.swish)

  /** Sends what's picked, or asks for the one thing missing. */
  const send = () => {
    const s = now()
    const v = see(s)
    if (!complete(s)) return change((d) => goTo(d, "who"))
    if (!s.cards.length || s.picks.some((id) => !v.covered(v.find(id)))) return base.send()
    void claimAndStay([...s.picks])
  }

  return {
    next: () => {
      const s = now()
      const f = s.form
      if (s.screen === "email") {
        if (!s.codeSent) return void sendCode()
        return void signIn((d) => {
          const w = see(d)
          if (!d.picks.length) return goTo(d, "days")
          if (!complete(d)) return goTo(d, "who")
          if (!d.cards.length) return goTo(d, "card")
          d.sel = w.find(d.picks.at(-1)!).day
          goTo(d, "days")
          say(d, "Välkommen tillbaka. Allt är ifyllt.")
        })
      }
      if (s.screen === "who") {
        const [name, personalNumber, swish] = [f.name ?? s.person.name, f.personalNumber ?? s.person.personalNumber, f.swish ?? s.person.swish]
        const error = personError(name, personalNumber, swish)
        if (error) return change((d) => say(d, error))
        return change((d) => {
          Object.assign(d.person, { name: name.trim(), personalNumber: digits(personalNumber), swish: digits(swish) })
          goTo(d, d.cards.length ? "days" : "card")
        })
      }
      // The card, last. With it saved, the claim can go.
      const error = cardError(s)
      if (error) return change((d) => say(d, error))
      const from = cal.fromIso(f.from!)!
      const early = s.picks.map((id) => see(s).find(id)).find((t) => t.day < from || t.day >= from + s.draftCard.days)
      if (early) return change((d) => say(d, `Kortet måste gälla ${cal.date(early.day)}, när du åkte`))
      const picks = [...s.picks]
      change((d) => {
        join(d)
        const { days, per, price } = d.draftCard
        d.cards = [{ id: crypto.randomUUID(), days, per: perFor({ days, per }, f.from!), price, ...see(d).cardRoute(d.draftCard), from, number: f.nr.trim().toUpperCase() }]
        if (picks.length) return
        goTo(d, "profile", true)
        say(d, "Kortet är sparat")
      })
      if (!picks.length) return
      void run("Skickar…", async () => {
        const { done, problem } = await claimAll(picks)
        change((d) => {
          if (done.length) d.just = { ids: done, kr: see(d).sum(done) }
          goTo(d, done.length ? "done" : "days")
          d.problem = problem
        })
      }, "Det gick inte att skicka just nu. Inget är krävt, så försök igen om en stund.")
    },
    /** Signed in already: no need to ask for the mail. */
    collect: () => (now().signedIn ? send() : change((d) => goTo(d, "email"))),
    send,
    claimLive: () => {
      const s = now()
      if (!s.live) return
      const v = see(s)
      if (complete(s) && v.covered(v.find(s.live))) return void claimAndStay([s.live])
      change((d) => {
        d.picks = [d.live!]
        goTo(d, "days")
      })
      send()
    },
    notOnLive: () => {
      const { live, saved } = now()
      base.notOnLive()
      if (live && saved[live]) void backend.dismiss(saved[live]).catch(console.error)
    },
    tapTrain: (id: string) => {
      const before = now().picks
      base.tapTrain(id)
      const { picks, saved } = now()
      if (picks.includes(id) && !before.includes(id)) backend.picked(see(now()).find(id))
      for (const gone of before.filter((p) => !picks.includes(p) && saved[p])) {
        void backend.dismiss(saved[gone]).catch(console.error)
        change((d) => void delete d.saved[gone])
      }
    },
    later: () =>
      void run("Sparar…", async () => {
        await savePicks()
        change((d, v) => {
          join(d)
          d.sel = v.find(d.picks.at(-1)!).day
          goTo(d, "days")
          say(d, "Sparat. Fortsätt när du vill.")
        })
      }, "Det gick inte att spara just nu. Försök igen."),
    /** UL's form opens in its own tab. We follow the claim once they say it's sent. */
    openUl: (id: string) => {
      window.open(claimProviderFor("sl").manualClaimUrl, "_blank", "noopener")
      if (now().signedIn) change((d) => void (d.asking = id))
    },
    sentToUl: (id: string) =>
      void run("Sparar…", async () => {
        const v = see(now())
        const t = v.find(id)
        const { claimId } = await backend.claimedByHand(t, v.kr(t))
        change((d) => {
          d.amounts[id] = v.kr(t)
          d.sent[id] = cal.today
          if (claimId) d.claimIds[id] = claimId
          Object.assign(d, { open: null, asking: null })
          say(d, "Sparat. Vi frågar om pengarna om en vecka.")
        })
      }, "Det gick inte att spara just nu. Försök igen."),
    notYet: () => {
      const s = now()
      backend.snooze(see(s).due.flatMap((id) => s.claimIds[id] ?? []))
      base.notYet()
    },
    save: (value: string) => {
      const s = now()
      const k = s.edit
      const error =
        !value.trim() ? null
        : k === "nr" && !CARD_NUMBER.test(value.trim()) ? "Kortnumret är 9 eller 10 tecken"
        : k === "name" && !value.trim().includes(" ") ? "Fyll i både för- och efternamn"
        : k === "personalNumber" && !validatePersonnummer(value).valid ? "Personnumret stämmer inte"
        : k === "swish" && digits(value).length < 10 ? "Fyll i ditt Swish-nummer"
        : null
      if (error) return change((d) => say(d, error))
      base.save(k === "swish" || k === "personalNumber" ? digits(value) : k === "nr" ? value.toUpperCase() : value)
    },
    saveCard: () => {
      const error = cardError(now())
      if (error) return change((d) => say(d, error))
      const claims = see(now()).cardClaims
      base.saveCard()
      // In Storybook the claim is sent at once. Here the card is saved, and then the claim goes.
      const s = now()
      if (claims && s.screen === "days" && s.picks.length) send()
    },
    login: () => void sendCode(),
    signIn: () =>
      void signIn((d) => {
        d.touched = false
        goTo(d, d.live && d.sent[d.live] == null ? "ask" : "days")
        // A new account has nothing to show yet. They pick their days like any visitor.
        if (!d.member) say(d, "Du är inloggad. Välj en dag du åkte.")
      }),
    logOut: () =>
      void run("Loggar ut…", async () => {
        await backend.signOut()
        store.update(fresh(cal))
      }, "Det gick inte att logga ut. Försök igen."),
    notify: (on: boolean) => {
      const leave = (text?: string, state = false) =>
        change((d, v) => {
          d.notify = state
          if (d.just) d.sel = v.find(d.just.ids.at(-1)!).day
          const { problem } = d
          goTo(d, "days")
          d.problem = problem
          if (text) say(d, text)
        })
      if (!on) return leave()
      void backend.notify(true).then((r) => leave(NOTIFY[r], r === "on"))
    },
    setNotify: (on: boolean) =>
      void backend.notify(on).then((r) =>
        change((d) => {
          d.notify = r === "on"
          if (r !== "off") say(d, NOTIFY[r])
        }),
      ),
    share: () => {
      const v = see(now())
      const t = v.shareable
      const text = t ? `${t.time} mot ${t.to} ${t.cancelled ? "blev inställt" : `var ${t.late} min sent`} ${cal.near(t.day).toLowerCase()}. Åkte du också med? Då kan du få ${v.kr(t)} kr tillbaka på ditt Movingo-kort.` : "Se vad dina sena tåg är värda på ditt Movingo-kort."
      const url = t ? backend.tipUrl(t) : "https://tagstrul.se"
      if (navigator.share) return void navigator.share({ text, url }).catch(() => {})
      void navigator.clipboard.writeText(`${text} ${url}`).then(
        () => change((d) => say(d, "Texten är kopierad")),
        () => change((d) => say(d, "Det gick inte att dela härifrån")),
      )
    },
  }
}

const NOTIFY = {
  on: "Vi säger till nästa gång",
  off: "",
  blocked: "Notiser är avstängda för Tågstrul i telefonen",
  unsupported: "På iPhone behöver du först lägga Tågstrul på hemskärmen",
}
