import { useState, type ReactNode } from "react"
import { useParams, useSearchParams } from "react-router"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Helmet } from "react-helmet-async"
import { queryKeys } from "@/lib/queries"
import { AppChrome } from "@/components/AppLayout"
import { HomePage } from "@/pages/HomePage"
import { ClaimAllPage } from "@/pages/ClaimAllPage"
import { ClaimPage } from "@/pages/ClaimPage"
import { RoutesPage } from "@/pages/RoutesPage"
import { ProfilePage } from "@/pages/ProfilePage"
import { CommutePage } from "@/pages/trips/TripLogPage"
import { pairStats, routeStats } from "./statsFixtures"
import { RoutePreviewCard } from "@/components/RoutePreview"
import { tripLog } from "./tripFixtures"
import { profile, scenarios, type ScenarioId } from "./fixtures"

const screens: Record<string, { tab: string; render: (id?: string) => ReactNode }> = {
  home: { tab: "/app", render: () => <HomePage /> },
  "claim-all": { tab: "/app", render: () => <ClaimAllPage /> },
  claim: { tab: "/app", render: () => <ClaimPage /> },
  routes: { tab: "/app/routes", render: () => <RoutesPage /> },
  profile: { tab: "/app/profile", render: () => <ProfilePage /> },
  trips: { tab: "/app/routes", render: (id?: string) => <CommutePage routeId="r1" initialTripId={id} tab="trips" /> },
  stats: { tab: "/app/routes", render: () => <CommutePage routeId="r1" tab="stats" /> },
  "add-route": {
    tab: "/app/routes",
    render: () => (
      <div className="app-padding pt-8">
        <div className="rounded-2xl bg-card p-4">
          <h2 className="text-lg font-bold tracking-tight">Ny pendling</h2>
          <p className="mt-3 text-xs font-medium text-muted-foreground">Från</p>
          <p className="text-[17px]">Uppsala C</p>
          <p className="mt-3 text-xs font-medium text-muted-foreground">Till</p>
          <p className="mb-4 text-[17px]">Stockholm C</p>
          <RoutePreviewCard stats={pairStats} time="07:39" />
        </div>
      </div>
    ),
  },
}

/** A query cache pre-filled with sample data, so real screens render without the API. */
function seededClient(scenarioId: ScenarioId) {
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

/**
 * One app screen rendered with sample data, for the phone frames on /storybook.
 * Links are disabled so a click can't leave the preview.
 */
export function StoryFramePage() {
  const { screen = "home", delayId } = useParams()
  const [params] = useSearchParams()
  const scenarioId = (params.get("scenario") ?? "inbox") as ScenarioId
  const [client] = useState(() => seededClient(scenarioId))
  const entry = screens[screen] ?? screens.home

  return (
    <QueryClientProvider client={client}>
      <Helmet>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div
        onClickCapture={(e) => {
          if ((e.target as HTMLElement).closest("a")) e.preventDefault()
        }}
      >
        <AppChrome activeTab={entry.tab}>{entry.render(delayId)}</AppChrome>
      </div>
    </QueryClientProvider>
  )
}
