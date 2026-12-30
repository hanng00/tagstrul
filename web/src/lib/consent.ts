const COOKIE_CONSENT_KEY = "cookie-consent"

export type ConsentStatus = "pending" | "accepted" | "rejected"

/** The visitor's answer to the cookie banner. "pending" until they give one. */
export function getConsent(): ConsentStatus {
  try {
    const stored = localStorage.getItem(COOKIE_CONSENT_KEY)
    if (stored === "accepted" || stored === "rejected") return stored
  } catch {
    // localStorage not available
  }
  return "pending"
}

export function storeConsent(status: "accepted" | "rejected") {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, status)
  } catch {
    // localStorage not available
  }
}
