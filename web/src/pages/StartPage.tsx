import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { HomeSeo } from "./HomePage"
import type { Link } from "@/features/days/live-start"
import { DaysApp } from "@/features/days/DaysApp"
import { createCalendar } from "@/features/days/calendar"
import { createLiveBackend } from "@/features/days/live-backend"
import { liveStart, readLink } from "@/features/days/live-start"
import { createLiveTrains } from "@/features/days/live-trains"
import type { Train } from "@/features/days/trains"
import { usePushNotifications } from "@/hooks/usePushNotifications"
import { useAuth } from "@/lib/use-auth"
import { Loading, Message } from "@/components/Message"
import { Btn } from "@/ds/day"

/**
 * tagstrul.se: the start page and the whole app in one, on real trains, accounts and claims.
 * A line's page shows it for that line.
 */
export function StartPage({ route, seo = <HomeSeo /> }: { route?: Link["route"]; seo?: ReactNode }) {
  // A new day means other days to claim for, so an app left open overnight starts over.
  const [day, setDay] = useState(() => new Date().toDateString())
  useEffect(() => {
    const check = () => document.visibilityState === "visible" && setDay(new Date().toDateString())
    document.addEventListener("visibilitychange", check)
    return () => document.removeEventListener("visibilitychange", check)
  }, [])
  return (
    <>
      {seo}
      <LiveDays key={`${day} ${route?.a} ${route?.b}`} route={route} />
    </>
  )
}

function LiveDays({ route }: { route?: Link["route"] }) {
  const auth = useAuth()
  const push = usePushNotifications()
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
    const q = new URLSearchParams(window.location.search)
    if (route) {
      q.set("fran", route.a)
      q.set("till", route.b)
    }
    const link = readLink(q, cal)
    if (route && link.entry === "google") link.entry = "route"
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
      tipPath: "/",
    })
    Promise.resolve(isAuthenticated ? backend.load() : null)
      .then((account) => {
        const start = liveStart(link, account, source, cal)
        // Back from a page the profile links to, or a reload there.
        if (start.member && start.screen === "days" && window.history.state?.shown === "profile") start.screen = "profile"
        setApp({ source, backend, entry: link.entry, start })
      })
      .catch((e) => {
        console.error(e)
        setApp("failed")
      })
  }, [isLoading, isAuthenticated, app, route])

  if (app === "failed")
    return (
      <Message title="Vi når inte dina uppgifter just nu" lead="Kolla att du har täckning och försök igen.">
        <Btn onClick={() => setApp(null)}>Försök igen</Btn>
      </Message>
    )
  if (!app) return <Loading />
  return <DaysApp {...app} />
}
