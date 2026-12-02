import { useEffect, useState } from "react"
import { MemoryRouter, Route, Routes, useNavigate } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "@/components/ui/sonner"
import { formatKr } from "@/pages/home/format"
import {
  Hero,
  LockScreen,
  MessageThread,
  MessagesIcon,
  Note,
  Notification,
  PrimaryButton,
  PublicHeader,
  Screen,
  Section,
  Steps,
  StickyAction,
  TrainCard,
} from "../../ds"
import { storyClient } from "../../mocks/client"
import { resetFakeAuth } from "../../mocks/auth"
import { onDbChange, resetDb } from "../../mocks/db"
import { tipMessage } from "../data"
import { ProtoLayout } from "../nav"
import { prototypeScreens } from "../prototypes"
import { LoginScreen } from "../screens/LoginScreen"
import { StartScreen } from "../screens/StartScreen"
import { atLeast, inviteLink, inviter, sharedTrain as train, useInvite } from "./state"

const NEW_USER = { firstName: "", lastName: "", email: "", phone: "", swishPhone: "", personalNumber: "", onboardingComplete: false }

/**
 * Sara's phone, all prototype screens: the text from Hannes, the invite page, Logga in,
 * Kom igång with the commute filled in from the link, then her Hem and Kräv ersättning.
 */
export function InviteePhone() {
  const { reach } = useInvite()
  const [client] = useState(() => {
    resetFakeAuth()
    resetDb({ scenario: "newUser", profile: NEW_USER })
    return storyClient({ signedIn: false })
  })

  // The backend's side of an invite: once Sara saves the commute, the late train she was on
  // this morning turns up as a trip to claim.
  useEffect(
    () =>
      onDbChange((db) => {
        const route = db.routes.find((r) => r.fromStation === train.fromStation && r.toStation === train.toStation)
        if (route && !db.delays.some((d) => d.delayId === train.delayId)) {
          db.delays.push({ ...train, routeId: route.routeId })
          reach("joined")
        }
        if (db.claims.some((c) => c.delayId === train.delayId)) reach("claimed")
      }),
    [reach]
  )

  return (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/messages"]}>
        <Routes>
          <Route path="/messages" element={<Messages />} />
          <Route path="/" element={<InviteLanding />} />
          <Route path="/login" element={<LoginScreen back={{ label: "Tipset", to: "/" }} />} />
          <Route path="/start" element={<StartScreen prefill={{ from: train.fromStation, to: train.toStation, time: train.scheduledDeparture, source: `${inviter} tips` }} />} />
          <Route path="/app" element={<ProtoLayout />}>
            {Object.entries(prototypeScreens()).map(([path, el]) =>
              path === "" ? <Route key="index" index element={el} /> : <Route key={path} path={path} element={el} />
            )}
          </Route>
        </Routes>
      </MemoryRouter>
      <Toaster position="bottom-center" />
    </QueryClientProvider>
  )
}

function Messages() {
  const { stage, reach } = useInvite()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  if (!atLeast(stage, "sent")) return <LockScreen empty="Inga notiser än. Skicka tipset från telefonen till vänster." />
  if (!open) {
    return (
      <LockScreen>
        <Notification app="Meddelanden" icon={<MessagesIcon />} title={inviter} body={`${tipMessage(train)} ${inviteLink}`} onTap={() => setOpen(true)} />
      </LockScreen>
    )
  }
  return (
    <MessageThread
      from={inviter}
      text={tipMessage(train)}
      preview={`${inviter} tipsar dig: ${formatKr(train.estimatedCompensation)} att hämta för ${train.scheduledDeparture}-tåget`}
      onOpen={() => {
        reach("opened")
        navigate("/")
      }}
    />
  )
}

/** The page the link opens. Public, before login: the train, the money, and how it works. */
function InviteLanding() {
  const navigate = useNavigate()
  const { reach } = useInvite()
  return (
    <>
      <PublicHeader action={{ label: "Logga in", to: "/login" }} />
      <Hero
        eyebrow={`${inviter} tipsade dig`}
        title={`Ditt tåg var ${train.delayMinutes} min sent. Du har ${formatKr(train.estimatedCompensation)} att hämta.`}
        lead="Reste du med Movingo? Då fyller vi i kravet åt dig, och pengarna kommer på Swish."
      />
      <Screen>
        <Section title="Ditt tåg i morse">
          <TrainCard train={train} />
          <Note>{train.disruptionReason}, enligt Trafikverket.</Note>
        </Section>
        <Section title="Så går det till">
          <Steps
            steps={[
              { title: "Logga in med e-post", body: "Inget lösenord, ingen app att ladda ner." },
              { title: "Kom igång", body: "Pendlingen är redan ifylld från länken. Lägg till ditt Movingo-kort och Swish." },
              { title: "Kräv", body: "Två tryck. Sedan bevakar vi dina tåg och säger till nästa gång." },
            ]}
          />
        </Section>
        <StickyAction noTabBar>
          <PrimaryButton
            onClick={() => {
              reach("signingUp")
              navigate("/login")
            }}
          >
            Kräv mina {formatKr(train.estimatedCompensation)}
          </PrimaryButton>
        </StickyAction>
      </Screen>
    </>
  )
}
