import { Navigate, Outlet, useLocation } from "react-router"
import { useProfile } from "@/lib/queries"
import { Loading } from "@/ds"

/** New users go to Kom igång first; once that's done, it sends them on to Hem. */
export function OnboardingGuard() {
  const { pathname, search } = useLocation()
  const { data: profile, isLoading } = useProfile()
  if (isLoading) return <Loading />

  const done = profile?.onboardingComplete === true
  const onOnboarding = pathname === "/onboarding"
  if (!done && !onOnboarding) return <Navigate to={`/onboarding${search}`} replace />
  if (done && onOnboarding) return <Navigate to="/app" replace />
  return <Outlet />
}
