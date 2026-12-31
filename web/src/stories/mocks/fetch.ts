import { popularRoutes, short } from "@/data/popular-routes"
import { createCalendar } from "@/features/days/calendar"
import { cardPrice, routeFacts, share } from "@/features/days/trains"
import type { RouteRanking } from "@/types"
import { archive, runs, stats } from "../fixtures/admin"
import { sampleTrains } from "../fixtures/dayTrains"

function ranking(): RouteRanking {
  const cal = createCalendar(sampleTrains.now)
  const routes = popularRoutes.map(({ from, to }) => {
    const days = sampleTrains.trains(short(from), short(to))
    const all = days.flat()
    const { runs, paying } = routeFacts(days, cardPrice(short(from), short(to)), cal.weekend)
    return { from, to, runs, paying, perTrip: all.reduce((n, t) => n + (t.pays ? share(t.delay) : 0), 0) / all.length }
  })
  return { days: 30, routes: routes.sort((x, y) => y.paying / y.runs - x.paying / x.runs) }
}

const answers: Record<string, () => unknown> = {
  "GET /public/route-ranking": ranking,
  "POST /public/feedback": () => ({ success: true, feedbackId: "f1" }),
  "GET /admin/stats": () => stats,
  "GET /admin/archive": () => archive,
  "GET /admin/archive/runs": () => runs,
  "POST /admin/archive/backfill": () => ({ queued: [archive.today], skipped: [] }),
}

/**
 * Answers the pages' API calls in the page itself. Storybook points them at a made-up API host
 * (see .storybook/main.ts), so nothing leaves the browser.
 */
export function installFakeApi() {
  const w = window as Window & { __fakeApi?: boolean }
  if (w.__fakeApi) return
  w.__fakeApi = true
  const api = import.meta.env.VITE_API_URL as string
  const realFetch = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const request = new Request(input, init)
    if (!api || !request.url.startsWith(api)) return realFetch(input, init)
    // A little latency, so loading states show the way they do on a phone.
    await new Promise((r) => setTimeout(r, 350))
    const key = `${request.method} ${new URL(request.url).pathname}`
    const answer = answers[key]
    return answer ? Response.json(answer()) : Response.json({ error: { code: "NOT_MOCKED", message: `Storybook har inget svar för ${key}`, retryable: false } }, { status: 501 })
  }
}
