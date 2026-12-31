import { useEffect } from "react"
import { useLocation } from "react-router"
import { trackPageView } from "@/lib/posthog"
import { trackGaPageView } from "@/lib/ga"

export function PostHogPageTracker() {
  const location = useLocation()

  useEffect(() => {
    const path = location.pathname + location.search
    trackPageView(window.location.origin + path)
    trackGaPageView(path)
  }, [location.pathname, location.search])

  return null
}
