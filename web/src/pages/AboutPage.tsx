import { useState } from "react"
import { useSearchParams } from "react-router"
import { SEO } from "@/components/SEO"
import { InfoPage, Section } from "@/components/InfoPage"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { faqItems } from "@/data/faq"
import { api } from "@/lib/api"
import { Btn, Faq, Field, Heading, Text, TextField } from "@/ds/day"

/** Who made this and why, the questions people ask, and a way to tell us something. */
export function AboutPage() {
  const [params] = useSearchParams()
  const otherRoutes = params.get("request") === "other-routes"
  return (
    <>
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
      <InfoPage
        name="om"
        title="Byggt av en pendlare"
        after={
          <>
            <Section title="Vanliga frågor" split>
              {faqItems.map((f) => (
                <Faq key={f.question} question={f.question}>
                  {f.answer}
                </Faq>
              ))}
            </Section>
            <div id="kontakt">
              <Section title="Skriv till oss" split>
                <Feedback initial={otherRoutes ? "Jag skulle vilja använda Tågstrul med en annan biljettyp:\n\n" : ""} source={otherRoutes ? "other_routes_request" : "about_page"} />
              </Section>
            </div>
          </>
        }
      >
        <div className="t-prose">
          <p>Tågstrul började med en Mälartåg-pendlare som tröttnade på att missa ersättningen för sena tåg.</p>
          <p>Reglerna säger att du har rätt till pengar tillbaka, men vem orkar hålla koll på varje resa och fylla i formulär? Det gör vi åt dig.</p>
          <p>
            <strong>Det är gratis, och vi tar ingen del av din ersättning.</strong>
          </p>
        </div>
      </InfoPage>
    </>
  )
}

function Feedback({ initial, source }: { initial: string; source: string }) {
  const [message, setMessage] = useState(initial)
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"writing" | "sending" | "sent" | "failed">("writing")

  async function send() {
    setState("sending")
    try {
      await api.submitFeedback({ message: message.trim(), email: email.trim() || undefined, source })
      setState("sent")
    } catch {
      setState("failed")
    }
  }

  if (state === "sent")
    return (
      <div role="status">
        <Heading>Tack, vi läser allt</Heading>
        {email.trim() && <Text className="mt-1">Vi svarar till {email.trim()}.</Text>}
      </div>
    )
  return (
    <form
      className="grid gap-5"
      style={{ maxWidth: 520 }}
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      <TextField label="Vad vill du berätta?" value={message} onChange={(e) => setMessage(e.target.value)} />
      {/* The rest waits until there is something to send. */}
      {message.trim() && (
        <div className="t-arrive grid gap-5">
          <Field label="E-post, om du vill ha svar" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Btn busy={state === "sending"}>{state === "sending" ? "Skickar" : "Skicka"}</Btn>
        </div>
      )}
      {state === "failed" && (
        <p role="alert" className="t-strong">
          Det gick inte att skicka. Din text är kvar, försök igen.
        </p>
      )}
    </form>
  )
}
