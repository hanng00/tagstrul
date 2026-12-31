import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { Link } from "react-router"
import { Btn } from "@/ds/day"
import { getConsent, storeConsent, type ConsentStatus } from "@/lib/consent"
import { setGaConsent } from "@/lib/ga"
import { setPostHogConsent } from "@/lib/posthog"

const subscribeToStorage = (callback: () => void) => {
  window.addEventListener("storage", callback)
  return () => window.removeEventListener("storage", callback)
}

const getServerSnapshot = (): ConsentStatus => "accepted"

/** Asks about cookies. Once that is answered, `then` takes its place. */
export function CookieConsentBanner({ then = null }: { then?: ReactNode }) {
  const storedStatus = useSyncExternalStore(subscribeToStorage, getConsent, getServerSnapshot)
  const [status, setStatus] = useState<ConsentStatus>(storedStatus)

  // Re-apply GA consent on load to match the stored choice (default is denied).
  useEffect(() => {
    if (storedStatus === "accepted") setGaConsent(true)
  }, [storedStatus])

  function handleAccept() {
    storeConsent("accepted")
    setStatus("accepted")
    setGaConsent(true)
    setPostHogConsent("accepted")
  }

  function handleReject() {
    storeConsent("rejected")
    setStatus("rejected")
    setGaConsent(false)
    setPostHogConsent("rejected")
  }

  if (status !== "pending" || storedStatus !== "pending") return then

  // Small and at the bottom, so the start page's numbers stay in view.
  return (
    <div className="t-banner">
      <p>
        Vi använder cookies för att se hur tjänsten används. <Link to="/cookies">Läs mer</Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Btn size="sm" tone="quiet" onClick={handleReject}>
          Bara nödvändiga
        </Btn>
        <Btn size="sm" tone="quiet" onClick={handleAccept}>
          Okej
        </Btn>
      </div>
    </div>
  )
}
