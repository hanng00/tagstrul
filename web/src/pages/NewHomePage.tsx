import { useEffect, useRef, useState, type ComponentProps } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { SEO } from "@/components/SEO"
import { DaysApp } from "@/features/days/DaysApp"
import { createCalendar } from "@/features/days/calendar"
import { createLiveBackend } from "@/features/days/live-backend"
import { liveStart, readLink } from "@/features/days/live-start"
import { createLiveTrains } from "@/features/days/live-trains"
import type { Train } from "@/features/days/trains"
import { usePushNotifications } from "@/hooks/usePushNotifications"
import { queryKeys, useAuth } from "@/lib/queries"
import { Loading, PrimaryButton } from "@/ds"

const PATH = "/ny"

/**
 * The new app on real trains, real accounts and real claims. It lives at /ny, unlisted, until it
 * replaces the start page and /app. Today's pages are untouched and share the same account.
 */
export function NewHomePage() {
  // A new day means other days to claim for, so an app left open overnight starts over.
  const [day, setDay] = useState(() => new Date().toDateString())
  useEffect(() => {
    const check = () => document.visibilityState === "visible" && setDay(new Date().toDateString())
    document.addEventListener("visibilitychange", check)
    return () => document.removeEventListener("visibilitychange", check)
  }, [])
  return (
    <>
      <SEO noindex />
      <LiveDays key={day} />
    </>
  )
}

function LiveDays() {
  const auth = useAuth()
  const push = usePushNotifications()
  const client = useQueryClient()
  // The backend outlives renders, and these change with each one.
  const latest = useRef({ auth, push })
  useEffect(() => {
    latest.current = { auth, push }
  })

  const [app, setApp] = useState<ComponentProps<typeof DaysApp> | "failed" | null>(null)
  const { isLoading, isAuthenticated } = auth
  useEffect(() => {
    // Only the first time: signing in later is handled by the app itself.
    if (isLoading || app) return
    const now = new Date()
    const cal = createCalendar(now)
    const known = new Map<string, Train>()
    const link = readLink(new URLSearchParams(window.location.search), cal)
    const source = createLiveTrains(cal, now, known)
    const backend = createLiveBackend({
      auth: {
        signIn: (email) => latest.current.auth.signIn(email),
        verifyOtp: (session, code) => latest.current.auth.verifyOtp(session, code),
        confirmAccount: (session, code) => latest.current.auth.confirmAccount(session, code),
        signOut: () => latest.current.auth.signOut(),
      },
      push: { subscribe: () => latest.current.push.subscribe(), unsubscribe: () => latest.current.push.unsubscribe() },
      cal,
      known,
      route: link.route,
      asked: link.asked,
      onSaved: () => {
        for (const queryKey of [queryKeys.delays, queryKeys.claims, queryKeys.routes, queryKeys.movingoCards, queryKeys.profile]) void client.invalidateQueries({ queryKey })
      },
      tipPath: PATH,
    })
    Promise.resolve(isAuthenticated ? backend.load() : null)
      .then((account) => setApp({ source, backend, entry: link.entry, start: liveStart(link, account, source, cal) }))
      .catch((e) => {
        console.error(e)
        setApp("failed")
      })
  }, [isLoading, isAuthenticated, app, client])

  if (app === "failed")
    return (
      <main data-look="day" className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
        <p>Vi når inte dina uppgifter just nu.</p>
        <PrimaryButton onClick={() => setApp(null)}>Försök igen</PrimaryButton>
      </main>
    )
  if (!app) return <Loading />
  return <DaysApp {...app} />
}
