import { useState, type ReactNode } from "react"
import { useParams, useSearchParams } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { Helmet } from "react-helmet-async"
import { AppChrome } from "@/components/AppLayout"
import { HomePage } from "@/pages/HomePage"
import { ClaimAllPage } from "@/pages/ClaimAllPage"
import { ClaimPage } from "@/pages/ClaimPage"
import { RoutesPage } from "@/pages/RoutesPage"
import { ProfilePage } from "@/pages/ProfilePage"
import { CommutePage } from "@/pages/trips/TripLogPage"
import { pairStats } from "./statsFixtures"
import { RoutePreviewCard } from "@/components/RoutePreview"
import type { ScenarioId } from "./fixtures"
import { seededClient } from "./seeded-client"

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
