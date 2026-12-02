import { useEffect, useState, useSyncExternalStore } from "react"
import { Link } from "react-router"
import { QuietButton, SecondaryButton } from "@/ds"
import { setGaConsent } from "@/lib/ga"

const COOKIE_CONSENT_KEY = "cookie-consent"

type ConsentStatus = "pending" | "accepted" | "rejected"

function getStoredConsent(): ConsentStatus {
  try {
    const stored = localStorage.getItem(COOKIE_CONSENT_KEY)
    if (stored === "accepted" || stored === "rejected") {
      return stored
    }
  } catch {
    // localStorage not available
  }
  return "pending"
}

function setStoredConsent(status: "accepted" | "rejected") {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, status)
  } catch {
    // localStorage not available
  }
}

const subscribeToStorage = (callback: () => void) => {
  window.addEventListener("storage", callback)
  return () => window.removeEventListener("storage", callback)
}

const getServerSnapshot = (): ConsentStatus => "accepted"

export function CookieConsentBanner() {
  const storedStatus = useSyncExternalStore(subscribeToStorage, getStoredConsent, getServerSnapshot)
  const [status, setStatus] = useState<ConsentStatus>(storedStatus)

  // Re-apply GA consent on load to match the stored choice (default is denied).
  useEffect(() => {
    if (storedStatus === "accepted") setGaConsent(true)
  }, [storedStatus])

  function handleAccept() {
    setStoredConsent("accepted")
    setStatus("accepted")
    setGaConsent(true)
  }

  function handleReject() {
    setStoredConsent("rejected")
    setStatus("rejected")
    setGaConsent(false)
  }

  // Don't render if consent already given
  if (status !== "pending" && storedStatus !== "pending") {
    return null
  }

  // Small and at the bottom, so the start page's numbers stay in view.
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-3">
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
