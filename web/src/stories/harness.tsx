import { useState, type ReactNode } from "react"
import { MemoryRouter, Route, Routes } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "@/components/ui/sonner"
import { PhoneContainerCtx } from "@/ds/phone-context"
import AppSection from "@/screens/routes"
import { LoginScreen } from "@/screens/LoginScreen"
import { StartScreen } from "@/screens/StartScreen"
import { resetDb, type DbOverrides } from "./mocks/db"
import { storyClient } from "./mocks/client"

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
  /** Signed out, for flows that start at Logga in. */
  signedOut?: boolean
  /** Pages outside the app, keyed by path, e.g. the lock screen at "/lock". */
  outside?: Record<string, ReactNode>
}

/**
 * The app's real routes and screens, on a fake backend. Everything is clickable: claiming a
 * trip, adding a card or answering a question changes the data, and the screens follow.
 */
export function AppStory({ path = "/app", data = {}, signedOut, outside = {} }: AppStoryProps) {
  const [client] = useState(() => {
    resetDb(data)
    return storyClient({ signedIn: !signedOut })
  })
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/app/*" element={<AppSection />} />
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/onboarding" element={<StartScreen />} />
          {Object.entries(outside).map(([k, el]) => (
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
