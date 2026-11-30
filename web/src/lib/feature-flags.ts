import { useEffect, useState } from "react"
import { posthog } from "@/lib/posthog"

/**
 * True when a PostHog feature flag is on for this user. Always on in /storybook and in local
 * development, so unfinished screens can be tried there before the flag is rolled out.
 */
export function useFeatureFlag(flag: string): boolean {
  const forced = import.meta.env.DEV || window.location.pathname.startsWith("/storybook")
  const [enabled, setEnabled] = useState(() => forced || Boolean(posthog.isFeatureEnabled?.(flag)))
  useEffect(() => {
    if (forced) return
    return posthog.onFeatureFlags?.(() => setEnabled(Boolean(posthog.isFeatureEnabled(flag))))
  }, [flag, forced])
  return enabled
}
