import posthog from "posthog-js"
import { getConsent, type ConsentStatus } from "@/lib/consent"

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY
const POSTHOG_HOST = import.meta.env.VITE_POSTHOG_HOST || "https://eu.i.posthog.com"

/*
 * What we may do depends on the cookie banner:
 * - no answer yet: count, but keep everything in memory. Nothing is stored on the device.
 * - "Okej": also remember the visitor between visits, in a cookie and localStorage, and
 *   record the screen with all text masked.
 * - "Bara nödvändiga": page views only, in memory, never tied to an account.
 */
let consent: ConsentStatus = "pending"

/** Call before the first render, or the landing page view (the one with the UTM tags) is lost. */
export function initPostHog() {
  if (!POSTHOG_KEY) {
    console.warn("PostHog key not configured")
    return
  }

  consent = getConsent()
  if (consent !== "accepted") clearStoredPostHog()

  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    person_profiles: "identified_only",
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: true,
    // Clicked rows in the app show names, phone numbers and e-mails.
    mask_all_text: true,
    persistence: consent === "accepted" ? "localStorage+cookie" : "memory",
    capture_exceptions: true,
    // Session replay is switched on in the PostHog project.
    disable_session_recording: consent !== "accepted",
    session_recording: { maskAllInputs: true, maskTextSelector: "*" },
    before_send: (event) => (consent === "rejected" && event?.event !== "$pageview" ? null : event),
  })
}

/** Apply the visitor's answer to the cookie banner. */
export function setPostHogConsent(status: "accepted" | "rejected") {
  consent = status
  if (!POSTHOG_KEY) return
  if (status === "accepted") {
    posthog.set_config({ persistence: "localStorage+cookie", disable_session_recording: false })
  } else {
    posthog.reset()
  }
}

/** Remove what earlier versions stored without asking. */
function clearStoredPostHog() {
  const ours = (name: string) => name.startsWith(`ph_${POSTHOG_KEY}`)
  try {
    for (const store of [localStorage, sessionStorage]) {
      Object.keys(store).filter(ours).forEach((key) => store.removeItem(key))
    }
  } catch {
    // Storage not available
  }
  const root = window.location.hostname.split(".").slice(-2).join(".")
  for (const name of document.cookie.split("; ").map((c) => c.split("=")[0]).filter(ours)) {
    document.cookie = `${name}=; path=/; max-age=0`
    document.cookie = `${name}=; path=/; max-age=0; domain=.${root}`
  }
}

/** Tie this visit, and the poster it came from, to the account. The id only, no e-mail. */
export function identifyUser(userId: string) {
  if (!POSTHOG_KEY || consent === "rejected") return
  posthog.identify(userId)
}

export function resetUser() {
  if (!POSTHOG_KEY) return
  posthog.reset()
}

export function trackPageView(path?: string) {
  if (!POSTHOG_KEY) return
  posthog.capture("$pageview", {
    $current_url: path || window.location.href,
  })
}

function track(event: string, properties?: Record<string, unknown>) {
  if (!POSTHOG_KEY) return
  posthog.capture(event, properties)
}

/**
 * The steps from a poster scan to money back. The scan is the page view with
 * utm_source=affisch. Send these from the action, not the screen, so they survive a
 * redesign. Names and tags: docs/poster-tracking.md.
 */
export const events = {
  /** A visitor picked the train they ride. */
  trainPicked: (props: { from: string; to: string; departure: string }) => track("train_picked", props),

  /** The code from the e-mail was right. `newAccount` tells a sign-up from a login. */
  emailSaved: (props: { newAccount: boolean }) => track("email_saved", props),

  routeAdded: (props: { from: string; to: string; departure?: string }) => track("route_added", props),

  claimSubmitted: (props: { kr?: number; delayMinutes?: number; cancelled?: boolean }) => track("claim_submitted", props),

  /** The user says the money came. We never see the payment itself. */
  payoutConfirmed: (props: { kr: number }) => track("payout_confirmed", props),

  payoutRejected: () => track("payout_rejected"),
}
