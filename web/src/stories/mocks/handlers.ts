import { delay, http, HttpResponse } from "msw"
import type { Claim, MovingoCard, Profile, Route } from "@/types"
import { pairStats, routeStats } from "@/storybook/statsFixtures"
import { db, type ProtoRoute } from "./db"

/** A little latency, so loading states show the way they do on a phone. */
const LATENCY = 350

/** Claims in flight, by token, so the four claim steps add up to one claim. */
const pending = new Map<string, { delayId: string }>()

export const handlers = [
  http.get("*/delays", () => HttpResponse.json(db().delays)),
  http.post("*/delays/:id/dismiss", async ({ params }) => {
    await delay(LATENCY)
    db().delays = db().delays.map((d) => (d.delayId === params.id ? { ...d, dismissed: true } : d))
    return HttpResponse.json({})
  }),
  http.post("*/delays/:id/undismiss", async ({ params }) => {
    await delay(LATENCY)
    db().delays = db().delays.map((d) => (d.delayId === params.id ? { ...d, dismissed: false } : d))
    return HttpResponse.json({})
  }),

  http.get("*/routes", () => HttpResponse.json(db().routes)),
  http.post("*/routes", async ({ request }) => {
    await delay(LATENCY)
    const route: Route = { ...((await request.json()) as Omit<Route, "routeId">), routeId: `r${Date.now()}` }
    db().routes.push(route)
    return HttpResponse.json(route)
  }),
  // Prototype only, no such endpoint yet: edit a departure's time, window and pause.
  http.put("*/routes/:id", async ({ params, request }) => {
    await delay(LATENCY)
    const body = (await request.json()) as Partial<ProtoRoute>
    db().routes = db().routes.map((r) => (r.routeId === params.id ? { ...r, ...body } : r))
    return HttpResponse.json(db().routes.find((r) => r.routeId === params.id))
  }),
  http.delete("*/routes/:id", ({ params }) => {
    db().routes = db().routes.filter((r) => r.routeId !== params.id)
    return HttpResponse.json({})
  }),
  http.get("*/routes/:id/trips", () => HttpResponse.json(db().trips)),
  http.get("*/routes/:id/stats", ({ params }) => HttpResponse.json({ ...routeStats, routeId: params.id })),
  // Picking a trip makes it "mine" for that day and direction; unpicking gives it back.
  http.post("*/routes/:id/trips/:tripId/pick", ({ params }) => {
    const picked = db().trips.trips.find((t) => t.tripId === params.tripId)
    if (picked) {
      for (const t of db().trips.trips) {
        if (t.date !== picked.date || t.direction !== picked.direction) continue
        t.mine = t === picked
        t.picked = t === picked
      }
    }
    return HttpResponse.json(db().trips)
  }),
  http.delete("*/routes/:id/trips/:tripId/pick", ({ params }) => {
    const t = db().trips.trips.find((x) => x.tripId === params.tripId)
    if (t) {
      t.mine = false
      t.picked = false
    }
    return HttpResponse.json(db().trips)
  }),
  http.get("*/public/route-stats", () => HttpResponse.json(pairStats)),

  http.get("*/claims", () => HttpResponse.json(db().claims)),
  http.put("*/claims/:id/status", async ({ params, request }) => {
    await delay(LATENCY)
    const { status, actualCompensation } = (await request.json()) as Pick<Claim, "status" | "actualCompensation">
    db().claims = db().claims.map((c) =>
      c.claimId === params.id ? { ...c, status, actualCompensation, resolvedAt: new Date().toISOString() } : c
    )
    return HttpResponse.json({})
  }),
  // Prototype only, no such endpoint yet: "Inte än, fråga igen om en vecka".
  http.put("*/claims/:id/snooze", async ({ params, request }) => {
    await delay(LATENCY)
    const { until } = (await request.json()) as { until: string }
    db().claims = db().claims.map((c) => (c.claimId === params.id ? { ...c, snoozedUntil: until } : c))
    return HttpResponse.json({})
  }),

  http.post("*/claims/start", async ({ request }) => {
    await delay(LATENCY)
    const { delayId } = (await request.json()) as { delayId: string }
    const d = db().delays.find((x) => x.delayId === delayId)
    if (!d) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Resan finns inte", retryable: false } }, { status: 404 })
    const claimToken = `t-${delayId}-${Date.now()}`
    pending.set(claimToken, { delayId })
    const p = db().profile
    return HttpResponse.json({
      claimToken,
      step: "contact",
      delay: d,
      contact: { firstName: p.firstName ?? "", lastName: p.lastName ?? "", email: p.email ?? "", phone: p.phone ?? "" },
    })
  }),
  http.post("*/claims/contact", async ({ request }) => {
    await delay(LATENCY)
    const { claimToken } = (await request.json()) as { claimToken: string }
    const p = db().profile
    return HttpResponse.json({
      claimToken,
      step: "bank",
      bank: { personalNumber: p.personalNumber ?? "", swishPhone: p.swishPhone ?? p.phone ?? "" },
    })
  }),
  http.post("*/claims/bank", async ({ request }) => {
    await delay(LATENCY)
    const { claimToken } = (await request.json()) as { claimToken: string }
    return HttpResponse.json({ claimToken, barId: `bar-${Date.now()}`, step: "confirm" })
  }),
  http.post("*/claims/confirm", async ({ request }) => {
    await delay(LATENCY * 2)
    const { delayId } = (await request.json()) as { delayId: string }
    const d = db().delays.find((x) => x.delayId === delayId)!
    const now = new Date().toISOString()
    const claim: Claim = {
      claimId: `c-${delayId}`,
      delayId,
      fromStation: d.fromStation,
      toStation: d.toStation,
      date: d.date,
      scheduledDeparture: d.scheduledDeparture,
      delayMinutes: d.delayMinutes,
      estimatedCompensation: d.estimatedCompensation,
      status: "submitted",
      submittedAt: now,
    }
    db().claims.unshift(claim)
    db().delays = db().delays.map((x) => (x.delayId === delayId ? { ...x, claimed: true } : x))
    return HttpResponse.json({
      claimId: claim.claimId,
      confirmationId: `MT-${Math.floor(100000 + Math.random() * 900000)}`,
      status: "submitted",
      submittedAt: now,
    })
  }),

  // Prototype only: tips to colleagues.
  http.get("*/tips", () => HttpResponse.json(db().tips)),
  http.post("*/tips", async ({ request }) => {
    const { name } = (await request.json()) as { name: string }
    const tip = { tipId: `t-${Date.now()}`, name, sentAt: new Date().toISOString().slice(0, 10), stage: "sent" as const }
    db().tips.unshift(tip)
    return HttpResponse.json(tip)
  }),
  http.get("*/profile", () => HttpResponse.json(db().profile)),
  http.put("*/profile", async ({ request }) => {
    await delay(LATENCY)
    db().profile = { ...db().profile, ...((await request.json()) as Partial<Profile>) }
    return HttpResponse.json(db().profile)
  }),
  http.patch("*/profile", async ({ request }) => {
    await delay(LATENCY)
    db().profile = { ...db().profile, ...((await request.json()) as Partial<Profile>) }
    return HttpResponse.json(db().profile)
  }),

  http.get("*/movingo-cards", () => HttpResponse.json(db().cards)),
  http.post("*/movingo-cards", async ({ request }) => {
    await delay(LATENCY)
    const card: MovingoCard = { ...((await request.json()) as Omit<MovingoCard, "cardId">), cardId: `m${Date.now()}` }
    db().cards.push(card)
    return HttpResponse.json(card)
  }),
  http.delete("*/movingo-cards/:id", ({ params }) => {
    db().cards = db().cards.filter((c) => c.cardId !== params.id)
    return HttpResponse.json({})
  }),

  http.get("*/push/vapid-key", () => HttpResponse.json({ publicKey: "storybook" })),
  http.post("*/push/*", () => HttpResponse.json({})),
]
