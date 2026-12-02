import { useState } from "react"
import { useSearchParams } from "react-router"
import { Check, MessageSquare } from "lucide-react"
import { SEO } from "@/components/SEO"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { faqItems } from "@/data/faq"
import { api } from "@/lib/api"
import {
  EmptyState,
  ExpandRow,
  Hero,
  InlineEditRow,
  Leading,
  ListCard,
  ListRow,
  Note,
  Page,
  Panel,
  PrimaryButton,
  Prose,
  PublicFooter,
  PublicHeader,
  Screen,
  Section,
  Stack,
  TextArea,
} from "@/ds"

/** Who made this and why, the questions people ask, and a way to tell us something. */
export function AboutPage() {
  const [params] = useSearchParams()
  const otherRoutes = params.get("request") === "other-routes"
  return (
    <Page>
      <SEO
        title="Om oss"
        description="Tågstrul byggdes av en frustrerad Mälartåg-pendlare som tröttnade på att missa ersättningar för försenade tåg. Gratis tjänst för att kräva tillbaka pengar."
        canonical="/om"
      />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: "Om oss", url: "/om" },
        ]}
      />
      <PublicHeader back={{ label: "Tågstrul", to: "/" }} />
      <Hero title="Bakom appen" />
      <Screen>
        <Prose>
          <p>Tågstrul byggdes av en frustrerad Mälartåg-pendlare som tröttnade på att missa ersättningar för försenade tåg.</p>
          <p>
            Reglerna säger att du har rätt till pengar tillbaka vid förseningar, men vem orkar hålla koll på varje resa och fylla i formulär? Det gör vi
            åt dig.
          </p>
          <p>Appen är gratis att använda. Vi tar inte någon del av din ersättning.</p>
        </Prose>

        <Section title="Vanliga frågor">
          <ListCard>
            {faqItems.map((f) => (
              <ExpandRow key={f.question} title={f.question}>
                {f.answer}
              </ExpandRow>
            ))}
          </ListCard>
        </Section>

        <Feedback initial={otherRoutes ? "Jag skulle vilja använda Tågstrul med en annan biljettyp:\n\n" : ""} source={otherRoutes ? "other_routes_request" : "about_page"} />
      </Screen>
      <PublicFooter />
    </Page>
  )
}

function Feedback({ initial, source }: { initial: string; source: string }) {
  const [open, setOpen] = useState(Boolean(initial))
  const [message, setMessage] = useState(initial)
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    setSending(true)
    setError(null)
    try {
      await api.submitFeedback({ message: message.trim(), email: email.trim() || undefined, source })
      setSent(true)
      setMessage("")
    } catch {
      setError("Kunde inte skicka. Försök igen.")
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <Section title="Feedback">
        <EmptyState icon={<Check className="size-5" />} title="Tack, vi läser allt.">
          Lämnade du din e-post svarar vi där.
        </EmptyState>
      </Section>
    )
  }
  if (!open) {
    return (
      <Section title="Feedback">
        <ListCard>
          <ListRow leading={<Leading><MessageSquare className="size-4" /></Leading>} title="Skicka feedback eller förslag" onClick={() => setOpen(true)} />
        </ListCard>
      </Section>
    )
  }
  return (
    <Section title="Feedback">
      <Stack>
        <Panel>
          <TextArea aria-label="Meddelande" placeholder="Vad vill du berätta?" value={message} onChange={(e) => setMessage(e.target.value)} autoFocus />
        </Panel>
        <ListCard>
          <InlineEditRow live kind="email" label="E-post" value={email} onSave={setEmail} placeholder="Om du vill ha svar" />
        </ListCard>
        <PrimaryButton disabled={!message.trim()} loading={sending} onClick={send}>
          Skicka
        </PrimaryButton>
      </Stack>
      {error && <Note>{error}</Note>}
    </Section>
  )
}
