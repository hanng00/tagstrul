import { useNavigate } from "react-router"
import { AppIcon, LockScreen, Notification } from "../../ds"

/** The push that starts the flow. Tapping it opens Hem at Pengar, scrolled to it and highlighted. */
export function PushToClaims() {
  const navigate = useNavigate()
  return (
    <LockScreen>
      <Notification
        app="Tågstrul"
        icon={<AppIcon />}
        title="Har du fått 170 kr?"
        body="Mälardalstrafik borde ha betalat för 07:40 från Uppsala C. Tryck och svara, det tar två sekunder."
        onTap={() => navigate("/app?visa=pengar")}
      />
    </LockScreen>
  )
}
