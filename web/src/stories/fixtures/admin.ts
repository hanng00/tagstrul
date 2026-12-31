/** Made-up numbers for the admin pages. */
const DAY = 86_400_000
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY).toISOString()
const date = (daysAgo: number) => iso(daysAgo).slice(0, 10)

export const stats = {
  users: { total: 48, withRoutes: 41, withMovingoCards: 29, withOnboardingComplete: 24 },
  routes: { total: 77, withDepartureTime: 60, topStations: [{ station: "Stockholm C", count: 39 }, { station: "Uppsala C", count: 31 }, { station: "Västerås C", count: 8 }, { station: "Enköping", count: 6 }] },
  delays: { total: 212, claimable: 64, claimed: 71, dismissed: 18, cancelled: 57, byDelayTier: { tier20to39: 98, tier40to59: 36, tier60plus: 21 } },
  claims: { total: 71, submitted: 24, approved: 43, rejected: 4, totalEstimatedCompensation: 4310, totalActualCompensation: 2745 },
  feedback: { total: 2, recent: [{ message: "Fick 128 kr på Swish idag. Tack!", email: "anna@example.com", createdAt: iso(1) }, { message: "Kan ni lägga till resan till Norrköping?", createdAt: iso(4) }] },
  recentUsers: [0, 1, 1, 3].map((d, i) => ({ email: `pendlare${i + 1}@example.com`, createdAt: iso(d), hasRoutes: i < 3, hasMovingo: i < 2, onboardingComplete: i === 0 })),
  generatedAt: iso(0),
}

export const archive = {
  today: date(0),
  oldestFetchable: date(2),
  changes: { lastPollAt: new Date(Date.now() - 4 * 60_000).toISOString(), lastCount: 311 },
  days: Array.from({ length: 9 }, (_, n) => ({
    date: date(n),
    manifest: n === 0 || n === 2 || n > 6 ? null : { date: date(n), announcements: 128_400 - n * 911, stations: 612, partial: n === 1, settledAt: iso(n - 1), trigger: "schedule", bytes: 9.4e6 },
    changeFiles: n === 0 ? 212 : 0,
    fetchable: n < 3,
    ...(n > 2 && n < 7 ? { downloadUrl: "#" } : {}),
  })),
  stations: [{ signature: "U", name: "Uppsala C" }, { signature: "Cst", name: "Stockholm C" }],
  generatedAt: iso(0),
}

const run = (train: string, dep: string, arr: string, arrived: string | undefined, delayMinutes: number | null, deviations: string[] = []) => ({
  train,
  product: "Mälartåg",
  departurePlanned: `${date(3)}T${dep}`,
  departureActual: arrived && `${date(3)}T${dep}`,
  arrivalPlanned: `${date(3)}T${arr}`,
  arrivalActual: arrived && `${date(3)}T${arrived}`,
  delayMinutes,
  cancelled: !arrived,
  final: true,
  deviations,
})
export const runs = {
  date: date(3),
  from: { signature: "U", name: "Uppsala C" },
  to: { signature: "Cst", name: "Stockholm C" },
  summary: { runs: 5, onTime: 2, minor: 1, late: 1, cancelled: 1, unknown: 0, medianLateMinutes: 44 },
  runs: [run("811", "06:40", "07:18", "07:19", 1), run("817", "07:10", "07:48", "08:32", 44, ["Signalfel"]), run("819", "07:40", "08:18", undefined, null, ["Inställt"]), run("823", "08:10", "08:48", "08:59", 11), run("825", "08:40", "09:18", "09:18", 0)],
}
