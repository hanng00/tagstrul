import { useState } from "react"
import { MemoryRouter, Route, Routes, useNavigate } from "react-router"
import { Users } from "lucide-react"
import { Toaster } from "@/components/ui/sonner"
import { AppLayout } from "@/components/AppLayout"
import { AppIcon, EmptyState, LockScreen, Notification, NotificationBanner, PrimaryButton, Screen, ShareSheet, TabHeader } from "@/ds"
import { TipsaView } from "@/screens/TipsaScreen"
import { atLeast, invitee, inviteeContact, invitersTips, inviteLink, sharedTrain as train, useInvite } from "./state"

const TIPSA = "/app/profile/tipsa"

/**
 * PROTOTYPE. Hannes's phone: the delay push, Tipsa en kollega (the same screen as under
 * Profil), the share sheet, and then Sara's progress ticking along on the same screen.
 */
export function InviterPhone() {
  return (
    <MemoryRouter initialEntries={["/lock"]}>
      <Routes>
        <Route path="/lock" element={<Lock />} />
        <Route path="/app" element={<AppLayout />}>
          <Route path="profile/tipsa" element={<Tipsa />} />
          <Route path="*" element={<OutsideFlow />} />
          <Route index element={<OutsideFlow />} />
        </Route>
      </Routes>
      <ClaimedBanner />
      <Toaster position="bottom-center" />
    </MemoryRouter>
  )
}

function Lock() {
  const navigate = useNavigate()
  const { reach } = useInvite()
  return (
    <LockScreen>
      <Notification
        app="Tågstrul"
        icon={<AppIcon />}
        title={`${train.scheduledDeparture} mot ${train.toStation} är ${train.delayMinutes} min sent`}
        body={`Du får ~${train.estimatedCompensation} kr tillbaka. Sitter en kollega på samma tåg? Tipsa dem, de kan få lika mycket.`}
        onTap={() => {
          reach("inviting")
          navigate(TIPSA)
        }}
      />
    </LockScreen>
  )
}

function Tipsa() {
  const { stage, reach } = useInvite()
  const { tips, sara } = invitersTips(stage)
  const [sharing, setSharing] = useState(false)
  return (
    <>
      <TipsaView parent={{ label: "Profil", to: "/app/profile" }} tips={tips} train={train} link={inviteLink} following={sara} onShare={() => setSharing(true)} />
      {sharing && (
        <ShareSheet
          contacts={[inviteeContact, "Maja Holm", "Erik Sund", "Omar Ali"]}
          enabled={atLeast(stage, "sent") ? [] : [inviteeContact]}
          onClose={() => setSharing(false)}
          onPick={() => {
            setSharing(false)
            reach("sent")
          }}
        />
      )}
    </>
  )
}

/** The rest of Hannes's app isn't part of this flow; Flöden › Hem has it. */
function OutsideFlow() {
  return (
    <>
      <TabHeader title="Utanför flödet" />
      <Screen>
        <EmptyState
          icon={<Users className="size-5" />}
          title={`Här följer vi bara tipset till ${invitee}`}
          action={<PrimaryButton to={TIPSA}>Tillbaka till tipset</PrimaryButton>}
        >
          Resten av appen finns under Flöden › Hem, Pendlingar och Tipsa en kollega.
        </EmptyState>
      </Screen>
    </>
  )
}

/** When Sara has claimed, Hannes gets a push over whatever is open. */
function ClaimedBanner() {
  const { stage } = useInvite()
  const navigate = useNavigate()
  return (
    <NotificationBanner
      show={atLeast(stage, "claimed")}
      app="Tågstrul"
      icon={<AppIcon />}
      title={`${invitee} krävde ${train.estimatedCompensation} kr`}
      body="Tack vare ditt tips. Vi säger till när pengarna kommer."
      onTap={() => navigate(TIPSA)}
    />
  )
}
