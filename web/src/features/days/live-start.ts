import type { Account } from "./account"
import type { Calendar } from "./calendar"
import { signedInAs } from "./live-actions"
import { fresh, view, type Entry, type State } from "./state"
import { cardPrice, routeKey, shortName, STATIONS, type Route, type TrainSource } from "./trains"

/** What a link says about where to start. */
export interface Link {
  entry: Entry
  route: Route
  /** The link chose the route, so it's shown even to someone who travels another one. */
  chosen: boolean
  /** Straight to the login. */
  login: boolean
  tip: State["tip"]
  /** The delay a notification was about. */
  asked: string | null
}

const station = (v: string | null) => {
  const short = v && shortName(v)
  return short && STATIONS.includes(short) ? short : null
}

/**
 * `?fran=&till=` picks the route, and with `&dag=&tid=` it's a tip about one train.
 * `?resa=` comes from a notification, and `?logga-in=` from a login link. Posters are tagged with utm_source=affisch.
 */
export function readLink(q: URLSearchParams, cal: Calendar): Link {
  const [from, to] = [station(q.get("fran")), station(q.get("till"))]
  const [day, time] = [cal.fromIso(q.get("dag") ?? ""), q.get("tid")]
  const known = from && to && from !== to
  const tipped = known && day != null && day >= 0 && day <= cal.today && /^\d\d:\d\d$/.test(time ?? "")
  return {
    entry: tipped ? "tip" : q.get("utm_source") === "affisch" ? "poster" : "google",
    // A tip is read from the station the train was going to.
    route: !known ? { a: "Uppsala", b: "Stockholm" } : tipped ? { a: to, b: from } : { a: from, b: to },
    chosen: !!known && !tipped,
    login: q.has("logga-in"),
    tip: tipped ? { day, time: time!, to } : null,
    asked: q.get("resa"),
  }
}

export function liveStart(link: Link, account: Account | null, source: TrainSource, cal: Calendar): State {
  const s: State = { ...fresh(cal), notify: false, entry: link.entry, route: link.route }
  s.draftCard.price = cardPrice(link.route.a, link.route.b)
  if (link.tip) Object.assign(s, { tip: link.tip, sel: link.tip.day, touched: true })
  if (!account) {
    // The question from a notification comes after they have signed in.
    if (link.asked || link.login) s.screen = "login"
    return s
  }
  const v = view(source, cal, s)
  signedInAs(s, account, { find: (id) => v.find(id) ?? account.trains.get(id)!, same: v.same })
  if (account.asked) s.screen = "ask"
  if (s.member && link.chosen) {
    const key = routeKey(link.route.a, link.route.b)
    const only = s.commutes.length === 1 && routeKey(s.commutes[0].a, s.commutes[0].b) === key
    if (!only) s.look = link.route
  }
  return s
}
