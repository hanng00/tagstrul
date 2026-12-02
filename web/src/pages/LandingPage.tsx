import { useState } from "react"
import { useNavigate } from "react-router"
import { SEO } from "@/components/SEO"
import { FAQSchema, HowToSchema, OrganizationSchema, SoftwareApplicationSchema, WebSiteSchema } from "@/components/StructuredData"
import { faqItems } from "@/data/faq"
import { popularRoutes, stationToSlug } from "@/data/popular-routes"
import { useAuth } from "@/lib/queries"
import {
  ExpandRow,
  Hero,
  ListCard,
  ListRow,
  Note,
  Page,
  PairWorth,
  PrimaryButton,
  PublicFooter,
  PublicHeader,
  QuietButton,
  RouteRoller,
  Screen,
  Section,
  SheetField,
  Stack,
  StationInput,
  Steps,
} from "@/ds"

/** The commutes most people have, rolled through above the fold. */
const COMMUTES = [
  { from: "Uppsala C", to: "Stockholm C" },
  { from: "Västerås C", to: "Stockholm C" },
  { from: "Eskilstuna C", to: "Stockholm C" },
  { from: "Enköping", to: "Stockholm C" },
  { from: "Örebro C", to: "Stockholm C" },
]

/**
 * The start page. Above the fold: what Tågstrul does in one line, then what the common
 * commutes have actually paid, rolling from one to the next, with a button that starts
 * watching the one on screen. Below: any other route, how it works, and questions.
 */
export function LandingPage() {
  const navigate = useNavigate()
  const { isAuthenticated, isLoading } = useAuth()
  // Signed in already: straight to the app (or Kom igång, with the route filled in).
  const start = (route?: { from: string; to: string }) => {
    const q = route ? `?${new URLSearchParams({ fran: route.from, till: route.to })}` : ""
    navigate(isAuthenticated ? (route ? `/onboarding${q}` : "/app") : `/login${q}`)
  }

  return (
    <Page>
      <SEO canonical="/" />
      <OrganizationSchema />
      <WebSiteSchema />
      <SoftwareApplicationSchema />
      <HowToSchema />
      <FAQSchema items={faqItems} />

      <PublicHeader action={isLoading ? undefined : isAuthenticated ? { label: "Till appen", to: "/app" } : { label: "Logga in", to: "/login" }} />
      <Hero
        title="Tåget var sent. Pengarna är dina."
        lead="Pendlar du med Movingo? Tågstrul bevakar ditt tåg, säger till när det blir 20 min sent och fyller i kravet åt dig. Gratis."
      />

      <Screen>
        <Section title="Vad din pendling ger">
          <RouteRoller routes={COMMUTES}>
            {(route) => (
              <Stack>
                <PairWorth from={route.from} to={route.to} size="lg" />
                <PrimaryButton onClick={() => start(route)}>Bevaka {route.from.replace(/ C$/, "")} – {route.to.replace(/ C$/, "")}</PrimaryButton>
              </Stack>
            )}
          </RouteRoller>
          <Note>Riktiga tåg, inte en uppskattning: varje avgång på sträckan, som Trafikverket rapporterat den.</Note>
        </Section>

        <OtherRoute onStart={start} />

        <Section title="Så funkar det">
          <Steps
            steps={[
              { title: "Lägg in din pendling", body: "Sträckan, tåget du brukar ta och ditt Movingo-kort. En skärm, en minut." },
              { title: "Vi bevakar tågen", body: "Varje avgång, varje dag. Blir ditt tåg 20 min sent får du en notis." },
              { title: "Två tryck, sedan Swish", body: "Kravet är redan ifyllt. Tryck Skicka, så betalar Mälardalstrafik till ditt Swish." },
            ]}
          />
        </Section>

        <Section title="Vanliga frågor">
          <ListCard>
            {faqItems.map((f) => (
              <ExpandRow key={f.question} title={f.question}>
                {f.answer}
              </ExpandRow>
            ))}
          </ListCard>
        </Section>

        <Section title="Populära sträckor" more={{ to: "/stracka", label: "Alla" }}>
          <ListCard>
            {popularRoutes.slice(0, 6).map((r) => (
              <ListRow key={`${r.from}-${r.to}`} title={`${r.from} – ${r.to}`} subtitle="Förseningar och ersättning" to={`/stracka/${stationToSlug(r.from)}-till-${stationToSlug(r.to)}`} />
            ))}
          </ListCard>
        </Section>
      </Screen>

      <PublicFooter />
    </Page>
  )
}

/** Any other route: two stations, and what that one has paid. */
function OtherRoute({ onStart }: { onStart: (route: { from: string; to: string }) => void }) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  if (!open) {
    return (
      <Section title="Pendlar du någon annanstans?">
        <QuietButton onClick={() => setOpen(true)}>Kolla din egen sträcka</QuietButton>
      </Section>
    )
  }
  return (
    <Section title="Din sträcka">
      <Stack>
        <SheetField label="Från">
          <StationInput value={from} onChange={(e) => setFrom(e.target.value)} placeholder="T.ex. Knivsta" autoFocus />
        </SheetField>
        <SheetField label="Till">
          <StationInput value={to} onChange={(e) => setTo(e.target.value)} placeholder="T.ex. Stockholm C" />
        </SheetField>
        {from && to && from !== to && (
          <>
            <PairWorth from={from} to={to} />
            <PrimaryButton onClick={() => onStart({ from, to })}>Bevaka sträckan</PrimaryButton>
          </>
        )}
      </Stack>
    </Section>
  )
}
