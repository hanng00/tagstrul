import type { AuthSession, AuthTokens } from "@/lib/auth"
import { api } from "@/lib/api"
import { ApiError, request } from "@/lib/api-client"
import { formatPersonnummer } from "@/lib/personnummer"
import { events } from "@/lib/posthog"
import { confirmClaim } from "@/features/claims/confirm-claim"
import { startClaim } from "@/features/claims/start-claim"
import { submitBank } from "@/features/claims/submit-bank"
import { submitContact } from "@/features/claims/submit-contact"
import { snoozeClaim, snoozedUntil, today } from "@/screens/payout"
import type { Profile, Route as SavedRoute } from "@/types"
import { accountFrom, cardType, type Account } from "./account"
import type { DaysBackend, Kept } from "./backend"
import type { Calendar } from "./calendar"
import type { Person } from "./state"
import { dirTo, fullName, type Card, type Commute, type Route, type Train } from "./trains"

const trainNumber = (t: Train) => t.id.split("|")[3]

/** Tries again when the backend says it's worth it. */
async function retrying<T>(task: () => Promise<T>): Promise<T> {
  for (let n = 0; ; n++) {
    try {
      return await task()
    } catch (e) {
      if (n >= 2 || !(e instanceof ApiError) || !e.retryable) throw e
      await new Promise((r) => setTimeout(r, 1000 * 2 ** n))
    }
  }
}

interface Leg {
  from: string
  to: string
  hours: [number, number]
}
const legKey = (l: Pick<Leg, "from" | "to">) => `${l.from}>${l.to}`

/** A commute is saved as one route per direction. */
export function legsOf(commutes: Commute[]): Leg[] {
  return commutes.flatMap((c) => {
    const back = dirTo(c)
    const [out, home] = [c.hours[(1 - back) as 0 | 1], c.hours[back]]
    const [a, b] = [fullName(c.a), fullName(c.b)]
    return [...(out ? [{ from: a, to: b, hours: out }] : []), ...(home ? [{ from: b, to: a, hours: home }] : [])]
  })
}

export interface Auth {
  signIn(email: string): Promise<AuthSession>
  verifyOtp(session: AuthSession, code: string): Promise<AuthTokens>
  confirmAccount(session: AuthSession, code: string): Promise<AuthSession>
  signOut(): Promise<void>
}

/** Whether this phone already gets notifications. */
async function subscribed() {
  try {
    if (Notification.permission !== "granted") return false
    const worker = await navigator.serviceWorker.getRegistration()
    return !!(await worker?.pushManager.getSubscription())
  } catch {
    return false
  }
}

interface Options {
  auth: Auth
  cal: Calendar
  /** Where claimed trains are kept, for the train source to find. */
  known: Map<string, Train>
  route: Route
  /** The delay a notification was about. */
  asked?: string | null
  push: { subscribe(): Promise<boolean>; unsubscribe(): Promise<boolean> }
  /** Something was saved, so the old screens should read it again. */
  onSaved(): void
  tipPath: string
}

/** The real thing: the same API, account and claims as the rest of the app. */
export function createLiveBackend({ auth, cal, known, route, asked, push, onSaved, tipPath }: Options): DaysBackend & { load(): Promise<Account> } {
  let session: AuthSession | null = null
  let queue: Promise<void> = Promise.resolve()
  let kept: Kept = { person: { name: "", swish: "", personalNumber: "", email: "" }, cards: [], commutes: [], paid: {}, denied: {} }
  let hasPhone = false
  let guess: string | null = null
  /** The backend's id for each saved card, by the id the screens use. */
  const cardIds = new Map<string, string>()
  /** The saved routes behind each direction. Old accounts can have several. */
  const legIds = new Map<string, string[]>()

  async function load(): Promise<Account> {
    const [profile, routes, cards, claims, delays] = await Promise.all([request<Profile>("/profile"), api.getRoutes(), api.getMovingoCards(), api.getClaims(), api.getDelays()])
    const account = accountFrom({ profile, routes, cards, claims, delays }, cal, { route, asked, snoozed: (id) => (snoozedUntil(id) ?? "") > today() })
    account.notify = await subscribed()
    known.clear()
    for (const [id, t] of account.trains) known.set(id, t)
    cardIds.clear()
    legIds.clear()
    for (const c of cards) cardIds.set(c.cardId, c.cardId)
    const remember = (r: SavedRoute) => legIds.set(`${r.fromStation}>${r.toStation}`, [...(legIds.get(`${r.fromStation}>${r.toStation}`) ?? []), r.routeId])
    routes.forEach(remember)
    hasPhone = !!profile.phone
    guess = account.assumed ? JSON.stringify(account.commutes) : null
    kept = structuredClone({ person: account.person, cards: account.cards, commutes: account.commutes, paid: account.paid, denied: account.denied })
    return account
  }

  async function savePerson(next: Person) {
    const was = kept.person
    if (next.name === was.name && next.swish === was.swish && next.personalNumber === was.personalNumber) return
    const [firstName, ...rest] = next.name.trim().split(/\s+/)
    await api.updateProfile({
      firstName,
      lastName: rest.join(" "),
      swishPhone: next.swish,
      personalNumber: next.personalNumber,
      ...(hasPhone ? {} : { phone: next.swish }),
      // The old screens ask for all of this again until it's set.
      ...(next.name && next.swish ? { onboardingComplete: true } : {}),
    })
    hasPhone = true
    kept.person = { ...next }
  }

  async function saveCards(next: Card[]) {
    for (const c of next) {
      const was = kept.cards.find((o) => o.id === c.id)
      const stations = { fromStation: fullName(c.a), toStation: fullName(c.b) }
      const dates = { purchaseDate: cal.iso(c.from), expiryDate: cal.iso(c.from + c.days - 1) }
      if (!was) {
        const saved = await api.addMovingoCard({ movingoId: c.number, cardType: cardType(c), price: c.price, priceConfirmed: true, ...dates, ...stations })
        cardIds.set(c.id, saved.cardId)
        kept.cards = [...kept.cards, { ...c }]
        continue
      }
      const patch = {
        ...(c.price !== was.price || c.guessed !== was.guessed ? { price: c.price } : {}),
        ...(c.number !== was.number ? { movingoId: c.number } : {}),
        ...(c.from !== was.from || c.days !== was.days ? dates : {}),
        ...(c.a !== was.a || c.b !== was.b ? stations : {}),
      }
      if (!Object.keys(patch).length) continue
      await api.updateMovingoCard(cardIds.get(c.id)!, patch)
      kept.cards = kept.cards.map((o) => (o.id === c.id ? { ...c } : o))
    }
    for (const gone of kept.cards.filter((o) => !next.some((c) => c.id === o.id))) {
      await api.deleteMovingoCard(cardIds.get(gone.id)!)
      kept.cards = kept.cards.filter((o) => o.id !== gone.id)
    }
  }

  async function saveCommutes(next: Commute[], sure: boolean) {
    if (guess) {
      if (!sure && JSON.stringify(next) === guess) return
      guess = null
      kept.commutes = []
    }
    const [before, after] = [legsOf(kept.commutes), legsOf(next)]
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      for (const l of after) {
        const was = before.find((o) => legKey(o) === legKey(l))
        if (was && String(was.hours) === String(l.hours)) continue
        const [id, ...extra] = legIds.get(legKey(l)) ?? []
        if (id) {
          await api.updateRouteHours(id, l.hours)
          // Several times on the same stretch have become one span of hours.
          for (const x of extra) await api.deleteRoute(x)
          legIds.set(legKey(l), [id])
        } else {
          const r = await api.addRoute({ fromStation: l.from, toStation: l.to, hours: l.hours })
          legIds.set(legKey(l), [r.routeId])
          events.routeAdded({ from: r.fromStation, to: r.toStation, departure: r.departureTime })
        }
      }
      for (const l of before.filter((o) => !after.some((x) => legKey(x) === legKey(o)))) {
        for (const id of legIds.get(legKey(l)) ?? []) await api.deleteRoute(id)
        legIds.delete(legKey(l))
      }
    }
    kept.commutes = structuredClone(next)
  }

  async function saveAnswers(next: Kept, claimIds: Record<string, string>) {
    for (const [id, kr] of Object.entries(next.paid)) {
      if (kept.paid[id] === kr || !claimIds[id]) continue
      await api.updateClaimStatus(claimIds[id], "approved", kr)
      events.payoutConfirmed({ kr })
      kept.paid = { ...kept.paid, [id]: kr }
    }
    for (const id of Object.keys(next.denied)) {
      if (kept.denied[id] || !claimIds[id]) continue
      await api.updateClaimStatus(claimIds[id], "rejected")
      events.payoutRejected()
      kept.denied = { ...kept.denied, [id]: true }
    }
  }

  const ride = async (t: Train, lateMinutes?: number) => {
    const { delayId } = await api.addRide({
      from: fullName(t.from),
      to: fullName(t.to),
      date: cal.iso(t.day),
      train: trainNumber(t),
      departure: t.time,
      ...(t.cancelled && lateMinutes ? { lateMinutes: lateMinutes >= 60 ? 60 : lateMinutes >= 40 ? 40 : 20 } : {}),
    })
    return delayId
  }
  /** Claimed from another phone, or by a tap that did get through: it counts as sent. */
  const unlessClaimed = async (task: () => Promise<{ claimId?: string }>) => {
    try {
      return await task()
    } catch (e) {
      if (e instanceof ApiError && e.statusCode === 409) return {}
      throw e
    }
  }

  return {
    load,
    kept: () => kept,
    async sendCode(email) {
      session = await auth.signIn(email)
    },
    async verify(code) {
      if (!session) throw new Error("No code was sent")
      if (session.type === "confirm_signup") {
        session = await auth.confirmAccount(session, code)
        return null
      }
      await auth.verifyOtp(session, code)
      return load()
    },
    signOut: () => auth.signOut(),
    save(next, claimIds, sure = false) {
      const copy = structuredClone(next)
      const ids = { ...claimIds }
      const task = queue.then(async () => {
        const before = kept
        const was = JSON.stringify(kept)
        await savePerson(copy.person)
        await saveCards(copy.cards)
        await saveCommutes(copy.commutes, sure)
        await saveAnswers(copy, ids)
        if (before !== kept || was !== JSON.stringify(kept)) onSaved()
      })
      queue = task.catch(() => {})
      return task
    },
    ride,
    claim: (t, person, lateMinutes) =>
      unlessClaimed(async () => {
        const delayId = await ride(t, lateMinutes)
        const [firstName, ...rest] = person.name.split(/\s+/)
        const started = await retrying(() => startClaim(delayId))
        const contact = await retrying(() => submitContact({ claimToken: started.claimToken, firstName, lastName: rest.join(" "), email: person.email, phone: started.contact.phone || person.swish }))
        const bank = await retrying(() => submitBank({ claimToken: contact.claimToken, personalNumber: formatPersonnummer(person.personalNumber), swishPhone: person.swish }))
        const { claimId } = await retrying(() => confirmClaim({ claimToken: bank.claimToken, barId: bank.barId, delayId }))
        events.claimSubmitted({ kr: started.delay.estimatedCompensation, delayMinutes: started.delay.delayMinutes, cancelled: started.delay.cancelled })
        onSaved()
        return { claimId }
      }),
    claimedByHand: (t, kr) =>
      unlessClaimed(async () => {
        const delayId = await ride(t)
        const { claimId } = await api.addClaim({
          delayId,
          fromStation: fullName(t.from),
          toStation: fullName(t.to),
          date: cal.iso(t.day),
          scheduledDeparture: t.time,
          delayMinutes: t.late,
          estimatedCompensation: kr,
        })
        onSaved()
        return { claimId }
      }),
    async dismiss(delayId) {
      await api.dismissDelay(delayId)
      onSaved()
    },
    async notify(on) {
      if (!on) {
        await push.unsubscribe()
        return "off"
      }
      if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported"
      return (await push.subscribe()) ? "on" : "blocked"
    },
    snooze: (claimIds) => claimIds.forEach(snoozeClaim),
    picked: (t) => events.trainPicked({ from: fullName(t.from), to: fullName(t.to), departure: t.time }),
    tipUrl: (t) => `${window.location.origin}${tipPath}?${new URLSearchParams({ fran: fullName(t.from), till: fullName(t.to), dag: cal.iso(t.day), tid: t.time })}`,
  }
}

