import { QueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/queries"
import { routeStats } from "./statsFixtures"
import { tripLog } from "./tripFixtures"
import { profile, scenarios, type ScenarioId } from "./fixtures"

/** A query cache pre-filled with sample data, so real screens render without the API. */
export function seededClient(scenarioId: ScenarioId) {
  const scenario = scenarios[scenarioId] ?? scenarios.inbox
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Infinity,
        gcTime: Infinity,
        retry: false,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
      mutations: { retry: false },
    },
  })
  client.setQueryData(["auth", "tokens"], {
    idToken: "storybook",
    accessToken: "storybook",
    refreshToken: "storybook",
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 365,
  })
  client.setQueryData(queryKeys.delays, scenario.delays)
  client.setQueryData(queryKeys.claims, scenario.claims)
  client.setQueryData(queryKeys.routes, scenario.routes)
  client.setQueryData(queryKeys.movingoCards, scenario.cards)
  client.setQueryData(queryKeys.profile, profile)
  for (const r of scenario.routes) {
    client.setQueryData(queryKeys.trips(r.routeId), tripLog)
    client.setQueryData(queryKeys.routeStats(r.routeId), { ...routeStats, routeId: r.routeId })
  }
  return client
}

