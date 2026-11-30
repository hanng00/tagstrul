import type { Trip, TripLog, TripRule, TripVerdict } from "@/types"

/**
 * Real trains between Uppsala C and Stockholm C from Trafikverket (26–29 Nov 2026), from the
 * train archive, placed 4 to 1 days before today. The verdicts and rules are worked out here
 * the way the backend will, so /storybook shows the trip log with real-looking data.
 *
 * [days ago, direction, train, product, dep planned, dep actual, arr planned, arr actual or
 *  estimate, arrival observed, cancelled, minutes late at arrival, Trafikverket's reason]
 */
type Row = [number, "out" | "back", string, string, string, string | null, string, string | null, boolean, boolean, number | null, string | null]

const rows: Row[] = [
  [-4, "out", "911", "Mälartåg", "06:10", "06:10", "06:47", "06:48", true, false, 1, null],
  [-4, "out", "813", "Mälartåg", "06:40", "06:42", "07:17", "07:22", true, false, 5, null],
  [-4, "out", "259", "SJ InterCity", "06:50", "06:52", "07:28", "07:29", true, false, 1, null],
  [-4, "out", "10961", "Mälartåg", "07:00", "07:02", "07:37", "07:43", true, false, 6, null],
  [-4, "out", "915", "Mälartåg", "07:08", "07:09", "07:47", "07:49", true, false, 2, null],
  [-4, "out", "10963", "Mälartåg", "07:30", "07:31", "08:07", "08:17", true, false, 10, null],
  [-4, "out", "13", "SJ InterCity", "07:35", "07:35", "08:16", "08:21", true, false, 5, null],
  [-4, "out", "817", "Mälartåg", "07:40", "07:42", "08:19", "08:41", true, false, 22, "Signalfel"],
  [-4, "out", "10965", "Mälartåg", "07:49", null, "08:33", null, false, true, null, null],
  [-4, "out", "261", "SJ InterCity", "07:52", "07:59", "08:28", "08:45", true, false, 17, "Signalfel"],
  [-4, "out", "51", "SJ InterCity", "08:06", "08:06", "08:46", "08:55", true, false, 9, null],
  [-4, "out", "919", "Mälartåg", "08:10", "08:11", "08:49", "09:00", true, false, 11, null],
  [-4, "out", "821", "Mälartåg", "08:44", "08:44", "09:22", "09:29", true, false, 7, null],
  [-4, "out", "263", "SJ InterCity", "08:51", "08:55", "09:28", "09:31", true, false, 3, null],
  [-4, "out", "925", "Mälartåg", "09:09", null, "09:46", "09:52", true, false, 6, "Spårändrat"],
  [-4, "out", "41", "SJ InterCity", "09:35", "09:35", "10:16", "10:27", true, false, 11, null],
  [-4, "out", "825", "Mälartåg", "09:44", "09:44", "10:21", "10:29", true, false, 8, "Spårändrat"],
  [-4, "back", "950", "Mälartåg", "16:11", "16:16", "16:49", "16:57", true, false, 8, null],
  [-4, "back", "280", "SJ InterCity", "16:32", "16:33", "17:09", "17:13", true, false, 4, "Spårändrat"],
  [-4, "back", "846", "Mälartåg", "16:37", "16:37", "17:15", "17:17", true, false, 2, null],
  [-4, "back", "54", "SJ InterCity", "16:44", "16:44", "17:23", "17:24", true, false, 1, null],
  [-4, "back", "10964", "Mälartåg", "16:59", null, "17:39", null, false, true, null, null],
  [-4, "back", "20954", "Mälartåg", "17:11", "17:22", "17:49", "18:00", true, false, 11, "Fordonsfel"],
  [-4, "back", "10966", "Mälartåg", "17:14", "17:14", "17:53", "17:58", true, false, 5, null],
  [-4, "back", "282", "SJ InterCity", "17:32", "17:45", "18:09", "18:23", true, false, 14, "Tågkö"],
  [-4, "back", "850", "Mälartåg", "17:37", "17:48", "18:15", "18:42", true, false, 27, "Personalbyte"],
  [-4, "back", "48", "SJ InterCity", "17:44", "17:55", "18:23", "18:49", true, false, 26, null],
  [-4, "back", "20958", "Mälartåg", "18:11", null, "18:49", null, false, true, null, null],
  [-4, "back", "284", "SJ InterCity", "18:31", "18:30", "19:09", "19:10", true, false, 1, null],
  [-4, "back", "854", "Mälartåg", "18:37", "18:37", "19:15", "19:14", true, false, -1, null],
  [-3, "out", "911", "Mälartåg", "06:10", "06:10", "06:47", "06:49", true, false, 2, "Spårändrat"],
  [-3, "out", "813", "Mälartåg", "06:40", "06:41", "07:17", "07:24", true, false, 7, "Spårändrat"],
  [-3, "out", "259", "SJ InterCity", "06:50", "06:52", "07:28", "07:30", true, false, 2, null],
  [-3, "out", "10961", "Mälartåg", "07:00", "07:00", "07:37", "07:56", true, false, 19, "Spårändrat"],
  [-3, "out", "915", "Mälartåg", "07:08", "07:08", "07:47", "07:46", true, false, -1, null],
  [-3, "out", "10963", "Mälartåg", "07:30", "07:33", "08:07", "08:13", true, false, 6, "Kort tåg"],
  [-3, "out", "13", "SJ InterCity", "07:35", "07:36", "08:16", "08:16", true, false, 0, null],
  [-3, "out", "817", "Mälartåg", "07:40", "07:40", "08:19", "08:22", true, false, 3, null],
  [-3, "out", "10965", "Mälartåg", "07:49", "07:51", "08:33", "08:31", true, false, -2, null],
  [-3, "out", "261", "SJ InterCity", "07:52", "07:55", "08:28", "08:53", true, false, 25, "Spårändrat"],
  [-3, "out", "51", "SJ InterCity", "08:06", "08:06", "08:46", "09:05", true, false, 19, "Tågkö"],
  [-3, "out", "919", "Mälartåg", "08:10", "08:10", "08:49", "09:08", true, false, 19, "Tågkö"],
  [-3, "out", "821", "Mälartåg", "08:44", "08:44", "09:22", "09:23", true, false, 1, null],
  [-3, "out", "263", "SJ InterCity", "08:51", "08:55", "09:28", "09:30", true, false, 2, null],
  [-3, "out", "925", "Mälartåg", "09:09", "09:09", "09:46", "09:48", true, false, 2, "Spårändrat"],
  [-3, "out", "41", "SJ InterCity", "09:35", "09:51", "10:16", "10:29", true, false, 13, "Personalbyte"],
  [-3, "out", "825", "Mälartåg", "09:44", "09:44", "10:21", "10:23", true, false, 2, null],
  [-3, "back", "950", "Mälartåg", "16:11", "16:11", "16:49", "16:48", true, false, -1, null],
  [-3, "back", "280", "SJ InterCity", "16:32", "16:32", "17:09", "17:07", true, false, -2, null],
  [-3, "back", "846", "Mälartåg", "16:37", "16:38", "17:15", "17:20", true, false, 5, null],
  [-3, "back", "54", "SJ InterCity", "16:44", "16:55", "17:23", "17:34", true, false, 11, null],
  [-3, "back", "10964", "Mälartåg", "16:59", "17:00", "17:39", "17:41", true, false, 2, null],
  [-3, "back", "20954", "Mälartåg", "17:11", "17:11", "17:49", "17:52", true, false, 3, "Spårändrat"],
  [-3, "back", "10966", "Mälartåg", "17:14", "17:14", "17:53", "17:55", true, false, 2, null],
  [-3, "back", "282", "SJ InterCity", "17:32", "17:34", "18:09", "18:06", true, false, -3, null],
  [-3, "back", "850", "Mälartåg", "17:37", "17:37", "18:15", "18:14", true, false, -1, null],
  [-3, "back", "48", "SJ InterCity", "17:44", "17:43", "18:23", "18:26", true, false, 3, null],
  [-3, "back", "20958", "Mälartåg", "18:11", "18:20", "18:49", "18:59", true, false, 10, null],
  [-3, "back", "284", "SJ InterCity", "18:31", "18:30", "19:09", "19:08", true, false, -1, null],
  [-3, "back", "854", "Mälartåg", "18:37", "18:37", "19:15", "19:25", true, false, 10, null],
  [-2, "out", "10911", "Mälartåg", "06:00", "06:00", "06:37", "06:37", true, false, 0, null],
  [-2, "out", "813", "Mälartåg", "06:39", "06:40", "07:17", "07:17", true, false, 0, null],
  [-2, "out", "915", "Mälartåg", "07:10", "07:10", "07:47", "07:46", true, false, -1, null],
  [-2, "out", "817", "Mälartåg", "07:39", "07:39", "08:17", "08:15", true, false, -2, null],
  [-2, "out", "261", "SJ InterCity", "07:52", null, "08:28", "08:28", true, false, 0, null],
  [-2, "out", "51", "SJ InterCity", "08:05", "08:09", "08:46", "08:49", true, false, 3, null],
  [-2, "out", "919", "Mälartåg", "08:10", "08:12", "08:49", "08:52", true, false, 3, null],
  [-2, "out", "821", "Mälartåg", "08:44", "08:44", "09:22", "09:23", true, false, 1, null],
  [-2, "out", "925", "Mälartåg", "09:09", "09:09", "09:46", "09:47", true, false, 1, null],
  [-2, "out", "15", "SJ InterCity", "09:35", "09:35", "10:16", "10:22", true, false, 6, "Spårändrat"],
  [-2, "out", "825", "Mälartåg", "09:44", "09:44", "10:21", "10:24", true, false, 3, null],
  [-2, "out", "265", "SJ InterCity", "09:51", "10:00", "10:28", "10:36", true, false, 8, "Spårändrat"],
  [-2, "back", "950", "Mälartåg", "16:11", "16:11", "16:49", "16:48", true, false, -1, null],
  [-2, "back", "846", "Mälartåg", "16:37", "16:37", "17:15", "17:16", true, false, 1, null],
  [-2, "back", "954", "Mälartåg", "17:11", "17:11", "17:49", "17:47", true, false, -2, null],
  [-2, "back", "282", "SJ InterCity", "17:31", "17:31", "18:09", "18:07", true, false, -2, null],
  [-2, "back", "850", "Mälartåg", "17:37", "17:36", "18:15", "18:13", true, false, -2, null],
  [-2, "back", "48", "SJ InterCity", "17:44", "17:45", "18:23", "18:23", true, false, 0, null],
  [-2, "back", "958", "Mälartåg", "18:11", "18:11", "18:49", "18:47", true, false, -2, null],
  [-2, "back", "854", "Mälartåg", "18:37", "18:37", "19:15", "19:14", true, false, -1, null],
  [-1, "out", "10911", "Mälartåg", "06:00", "06:00", "06:37", "06:37", true, false, 0, null],
  [-1, "out", "813", "Mälartåg", "06:39", "06:40", "07:17", "07:23", true, false, 6, null],
  [-1, "out", "915", "Mälartåg", "07:10", "07:11", "07:47", "07:57", true, false, 10, "Spårändrat"],
  [-1, "out", "817", "Mälartåg", "07:39", "07:50", "08:17", "08:29", true, false, 12, "Elfel"],
  [-1, "out", "919", "Mälartåg", "08:10", "08:14", "08:49", "08:51", true, false, 2, null],
  [-1, "out", "821", "Mälartåg", "08:44", "08:45", "09:22", "09:31", true, false, 9, null],
  [-1, "out", "925", "Mälartåg", "09:09", "09:12", "09:46", "09:58", true, false, 12, null],
  [-1, "out", "825", "Mälartåg", "09:44", "09:45", "10:21", "10:34", true, false, 13, null],
  [-1, "out", "265", "SJ InterCity", "09:51", "09:59", "10:28", "10:35", true, false, 7, null],
  [-1, "back", "950", "Mälartåg", "16:11", "16:11", "16:49", "16:46", true, false, -3, null],
  [-1, "back", "846", "Mälartåg", "16:37", "16:43", "17:15", "17:24", true, false, 9, null],
  [-1, "back", "54", "SJ InterCity", "16:44", "16:44", "17:23", "17:27", true, false, 4, null],
  [-1, "back", "954", "Mälartåg", "17:11", "17:11", "17:49", "17:51", false, false, 2, null],
  [-1, "back", "282", "SJ InterCity", "17:32", "17:33", "18:09", null, false, false, null, null],
  [-1, "back", "850", "Mälartåg", "17:37", null, "18:15", null, false, false, null, null],
  [-1, "back", "48", "SJ InterCity", "17:44", null, "18:23", null, false, false, null, null],
  [-1, "back", "958", "Mälartåg", "18:11", "18:17", "18:49", null, false, false, null, null],
  [-1, "back", "284", "SJ InterCity", "18:31", null, "19:09", null, false, false, null, null],
  [-1, "back", "854", "Mälartåg", "18:37", null, "19:15", null, false, false, null, null]
]

const WATCHED = { out: "07:40", back: "17:40" }
const CARD = { label: "Movingo 30 dagar", price: 2650, travelDays: 30 }
const TRIP_PRICE = Math.round(CARD.price / CARD.travelDays)

function isoDay(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

function percentFor(delay: number | null, cancelled: boolean) {
  if (cancelled || (delay ?? 0) >= 60) return 100
  if ((delay ?? 0) >= 40) return 75
  if ((delay ?? 0) >= 20) return 50
  return 0
}

/** Claims we pretend the user already sent, and trips waiting in their inbox. */
const CLAIMED = new Set(["-4-back-850"])
const IN_INBOX = new Set(["-4-out-817"])
/** Days where the user said "Jag åkte med detta" on another train than the closest. */
const PICKED: Record<string, string> = { "-2-out": "261" }

function toTrip(row: Row, mine: boolean, picked = false): Trip {
  const [daysAgo, direction, train, product, dp, da, ap, aa, observed, cancelled, delay, reason] = row
  const date = isoDay(daysAgo)
  const final = observed || cancelled
  const watched = WATCHED[direction]
  const percent = percentFor(delay, cancelled)
  const late = percent > 0
  const key = `${daysAgo}-${direction}-${train}`

  const rules: TripRule[] = [
    picked
      ? { id: "watched", passed: true, label: "Du åkte med detta", detail: "Du valde tåget själv" }
      : mine
      ? { id: "watched", passed: true, label: "Din avgång", detail: `Närmast ${watched}, som du bevakar` }
      : { id: "watched", passed: false, label: "Inte din avgång", detail: `Du bevakar ${watched}` },
    {
      id: "late",
      passed: !final ? null : late,
      label: "Minst 20 min sent vid ankomst",
      detail: !final ? "Tåget är inte framme än enligt Trafikverket" : undefined,
      value: cancelled ? "Inställt" : delay !== null ? `${delay} min` : undefined,
    },
    { id: "operator", passed: true, label: "Ditt kort gäller på tåget", detail: product },
    { id: "notScheduledChange", passed: true, label: "Ingen tidtabellsändring", detail: "Inget aviserat mer än 72 h innan" },
    { id: "card", passed: true, label: "Giltigt Movingo-kort", detail: CARD.label },
    { id: "deadline", passed: true, label: "Inom kravtiden", value: `${30 + daysAgo} d kvar` },
  ]
  // A failed rule makes the later money rules moot: show them as not checked.
  const firstFail = rules.findIndex((r) => r.passed === false)
  if (firstFail >= 0) rules.forEach((r, i) => i > firstFail && r.id !== "watched" && (r.passed = null))
  rules.sort((a, b) => Number(a.passed !== false) - Number(b.passed !== false))

  const verdict: TripVerdict = !mine
    ? "other"
    : !final
      ? "pending"
      : late
        ? "paid"
        : (delay ?? 0) >= 15
          ? "near"
          : "onTime"

  return {
    tripId: key,
    routeId: "r1",
    date,
    direction,
    fromStation: direction === "out" ? "Uppsala C" : "Stockholm C",
    toStation: direction === "out" ? "Stockholm C" : "Uppsala C",
    train,
    product,
    departurePlanned: dp,
    departureActual: da ?? undefined,
    arrivalPlanned: ap,
    arrivalActual: aa ?? undefined,
    delayMinutes: cancelled ? null : delay,
    cancelled,
    final,
    reason: reason ?? undefined,
    mine,
    ...(picked ? { picked } : {}),
    verdict,
    rules,
    compensation:
      verdict === "paid"
        ? {
            amount: Math.round((TRIP_PRICE * percent) / 100),
            percent,
            tripPrice: TRIP_PRICE,
            cardLabel: CARD.label,
            cardPrice: CARD.price,
            travelDays: CARD.travelDays,
          }
        : undefined,
    delayId: IN_INBOX.has(key) || CLAIMED.has(key) ? `d-${key}` : undefined,
    claimed: CLAIMED.has(key),
    source: "trafikverket",
    fetchedAt: `${date}T23:04:00`,
  }
}

/** Marks the train closest to the watched time, per day and direction, as the user's own. */
function buildTrips(): Trip[] {
  const closest = new Map<string, Row>()
  for (const row of rows) {
    const k = `${row[0]}-${row[1]}`
    const target = minutes(WATCHED[row[1]])
    const prev = closest.get(k)
    if (!prev || Math.abs(minutes(row[4]) - target) < Math.abs(minutes(prev[4]) - target)) closest.set(k, row)
  }
  return rows.map((row) => {
    const pick = PICKED[`${row[0]}-${row[1]}`]
    if (pick) return toTrip(row, row[2] === pick, row[2] === pick)
    const own = closest.get(`${row[0]}-${row[1]}`)
    return toTrip(row, own === row && Math.abs(minutes(row[4]) - minutes(WATCHED[row[1]])) <= 60)
  })
}

export const tripLog: TripLog = {
  routeId: "r1",
  stations: ["Uppsala C", "Stockholm C"],
  watched: WATCHED,
  trips: buildTrips(),
}
