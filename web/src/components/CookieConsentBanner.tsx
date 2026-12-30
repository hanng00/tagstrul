import { useEffect, useState, useSyncExternalStore } from "react"
import { Link } from "react-router"
import { QuietButton, SecondaryButton } from "@/ds"
import { getConsent, storeConsent, type ConsentStatus } from "@/lib/consent"
import { setGaConsent } from "@/lib/ga"
import { setPostHogConsent } from "@/lib/posthog"

const subscribeToStorage = (callback: () => void) => {
  window.addEventListener("storage", callback)
  return () => window.removeEventListener("storage", callback)
}

const getServerSnapshot = (): ConsentStatus => "accepted"

export function CookieConsentBanner() {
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

  // Don't render if consent already given
  if (status !== "pending" && storedStatus !== "pending") {
    return null
  }

  // Small and at the bottom, so the start page's numbers stay in view.
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-3 print:hidden">
      <div className="animate-fade-up mx-auto max-w-lg rounded-2xl bg-card p-4 shadow-lg">
        <p className="text-[13px] leading-snug text-muted-foreground">
          Vi använder cookies för att se hur tjänsten används.{" "}
          <Link to="/cookies" className="font-semibold text-primary underline underline-offset-2">
            Läs mer
          </Link>
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <QuietButton onClick={handleReject}>Bara nödvändiga</QuietButton>
          <SecondaryButton onClick={handleAccept}>Okej</SecondaryButton>
        </div>
      </div>
    </div>
  )
}
