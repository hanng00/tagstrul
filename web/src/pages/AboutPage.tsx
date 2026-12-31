import { useState } from "react"
import { useSearchParams } from "react-router"
import { SEO } from "@/components/SEO"
import { InfoPage, Section } from "@/components/InfoPage"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { api } from "@/lib/api"
import { Btn, Field, Heading, Row, Text, TextField } from "@/ds/day"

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
            <Section title="Det här ber vi om, och varför" split>
              <Row title="Din mejl" note="Så att du kan logga in och hitta dina resor igen." />
              <Row title="Namn och personnummer" note="Tågbolaget betalar till en person, inte till oss, och behöver veta vem." />
              <Row title="Ditt nummer för Swish" note="Dit skickar tågbolaget pengarna." />
              <Row title="Numret på ditt Movingo-kort" note="Visar att du hade ett kort som gällde den dagen." />
              <Text small className="mt-4">
                Vi frågar först när du har valt en resa att få pengar för. Vi säljer aldrig dina uppgifter, och du kan radera kontot när du vill.
              </Text>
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
          <p>Du har rätt till pengarna, men det tar tid att hålla koll på varje resa och fylla i formulär. Det gör vi åt dig.</p>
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
