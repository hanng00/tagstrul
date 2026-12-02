import { useState, type ReactNode } from "react"
import { MemoryRouter, Route, Routes } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { AppLayout } from "@/components/AppLayout"
import { Toaster } from "@/components/ui/sonner"
import { HomePage } from "@/pages/HomePage"
import { ClaimPage } from "@/pages/ClaimPage"
import { ClaimAllPage } from "@/pages/ClaimAllPage"
import { RoutesPage } from "@/pages/RoutesPage"
import { CommutePage } from "@/pages/trips/TripLogPage"
import { ProfilePage } from "@/pages/ProfilePage"
import { resetDb, type DbOverrides } from "./mocks/db"
import { storyClient } from "./mocks/client"
import { PhoneContainerCtx } from "./phone-context"
import { ProtoLayout } from "./flows/nav"

/**
 * A phone-sized screen. `transform` makes it the containing block for `position: fixed`,
 * so the app's tab bar sits at the bottom of the phone instead of the browser window.
 */
export function Phone({ children, label }: { children: ReactNode; label?: string }) {
  const [portal, setPortal] = useState<HTMLElement | null>(null)
  return (
    <figure className="m-0 shrink-0">
      {label && <figcaption className="mb-3 text-[15px] font-semibold text-foreground">{label}</figcaption>}
      <div
        data-phone
        className="relative h-[844px] w-[390px] overflow-hidden rounded-[2.75rem] border-[10px] border-foreground/90 bg-background shadow-xl"
        style={{ transform: "translateZ(0)" }}
      >
        <PhoneContainerCtx.Provider value={portal}>
          <div className="h-full overflow-y-auto overscroll-contain">{children}</div>
        </PhoneContainerCtx.Provider>
        <div ref={setPortal} />
      </div>
    </figure>
  )
}

export interface AppStoryProps {
  /** Where the app opens, e.g. "/app" or "/app/claim/d1". */
  path?: string
  /** What the fake backend holds when the story starts. */
  data?: DbOverrides
  /**
   * Swap one screen for a prototype, keyed by route path below /app (e.g. "claim/:delayId").
   * A key the app doesn't have adds a new screen inside the app; a key starting with "/"
   * adds one outside it, like the lock screen.
   */
  screens?: Record<string, ReactNode>
  /** The prototype frame: tab bar always lit, slide transitions. Off shows the app's own. */
  protoNav?: boolean
}

const REAL_SCREENS = ["", "claim/:delayId", "claim-all", "routes", "profile"]

/**
 * The real app below /app, on a fake backend. Everything is clickable: claiming a trip,
 * adding a card or hiding a trip changes the data, and the screens follow.
 */
export function AppStory({ path = "/app", data = {}, screens = {}, protoNav = false }: AppStoryProps) {
  const [client] = useState(() => {
    resetDb(data)
    return storyClient()
  })
  const pick = (key: string, real: ReactNode) => screens[key] ?? real

  return (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/app" element={protoNav ? <ProtoLayout /> : <AppLayout />}>
            <Route index element={pick("", <HomePage />)} />
            <Route path="claim/:delayId" element={pick("claim/:delayId", <ClaimPage />)} />
            <Route path="claim-all" element={pick("claim-all", <ClaimAllPage />)} />
            <Route path="routes" element={pick("routes", <RoutesPage />)} />
            <Route path="routes/:routeId/trips" element={<CommutePage />} />
            <Route path="routes/:routeId/stats" element={<CommutePage />} />
            <Route path="profile" element={pick("profile", <ProfilePage />)} />
            {Object.entries(screens)
              .filter(([k]) => !k.startsWith("/") && !REAL_SCREENS.includes(k))
              .map(([k, el]) => (
                <Route key={k} path={k} element={el} />
              ))}
          </Route>
          {Object.entries(screens)
            .filter(([k]) => k.startsWith("/"))
            .map(([k, el]) => (
              <Route key={k} path={k} element={el} />
            ))}
          <Route path="*" element={<LeftTheApp />} />
        </Routes>
      </MemoryRouter>
      <Toaster position="bottom-center" />
    </QueryClientProvider>
  )
}

function LeftTheApp() {
  return (
    <div className="flex h-full items-center justify-center p-8 text-center text-[15px] text-muted-foreground">
      Den här länken leder ut ur appen. Starta om storyn för att börja om.
    </div>
  )
}
