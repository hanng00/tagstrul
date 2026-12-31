import { useState } from "react"
import { usePWAInstall } from "@/hooks/usePWAInstall"
import { Btn } from "@/ds/day"

export function PWAInstallBanner() {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall()
  const [dismissed, setDismissed] = useState(() => {
    return sessionStorage.getItem("pwa-banner-dismissed") === "true"
  })

  const handleDismiss = () => {
    setDismissed(true)
    sessionStorage.setItem("pwa-banner-dismissed", "true")
  }

  const handleInstall = async () => {
    const installed = await promptInstall()
    if (installed) {
      handleDismiss()
    }
  }

  if (isInstalled || dismissed || (!canInstall && !isIOS)) return null

  return (
    <div className="t-banner">
      <p>
        <b>Ha Tågstrul på hemskärmen</b>
        {/* An iPhone has no way to ask, so we say where it is. */}
        {isIOS ? "Tryck på Dela i webbläsaren och välj Lägg till på hemskärmen." : "Då är dina sena tåg ett tryck bort."}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Btn size="sm" tone="quiet" onClick={handleDismiss}>
          {isIOS ? "Okej" : "Inte nu"}
        </Btn>
        {!isIOS && (
          <Btn size="sm" onClick={handleInstall}>
            Lägg till
          </Btn>
        )}
      </div>
    </div>
  )
}
