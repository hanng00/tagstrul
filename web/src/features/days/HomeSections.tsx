import { Link } from "react-router"
import { Btn, Faq, Heading, Row, Text } from "@/ds/day"
import { Section, SiteFooter, Tiers } from "@/components/InfoPage"
import { faqItems } from "@/data/faq"
import { popularRoutes, routePath, short } from "@/data/popular-routes"

/** Short answers. The ones about tickets and data are today's wording, word for word. */
const today = (q: string) => faqItems.find((f) => f.question === q)?.answer ?? ""
// eslint-disable-next-line react-refresh/only-export-components
export const homeFaq = [
  { question: "Hur mycket får jag?", answer: "Hälften av dagens kortpris vid 20 minuter, tre fjärdedelar vid 40 och hela vid 60. Dagens kortpris är vad kortet kostade delat med antalet dagar." },
  { question: "Om tåget blev inställt?", answer: "Vi räknar med att du tog nästa tåg som gick. Tog du ett annat ändrar du det med ett tryck." },
  { question: "Hur gamla resor kan jag kräva för?", answer: "Resor från de senaste 30 dagarna." },
  { question: "När kommer pengarna?", answer: "Oftast inom 2 till 4 veckor, direkt till ditt Swish." },
  { question: "Vilka biljetter och sträckor stöds?", answer: today("Vilka biljetter och sträckor stöds?") },
  { question: "Är tjänsten gratis?", answer: "Ja, helt gratis. Vi tar ingen del av dina pengar." },
  { question: "Är mina uppgifter säkra?", answer: today("Är mina uppgifter säkra?") },
]

/**
 * The homepage below the tool: how it works, what it pays, routes, why it exists, questions.
 * One idea each. Longer reading lives on the route pages, in the guides and on Om oss.
 */
export function HomeSections({ onStart }: { onStart: () => void }) {
  return (
    <>
      <Section title="Så funkar det">
        <div className="t-steps">
          {[
            ["Välj dagen", "Vi har redan hittat tågen som var sena."],
            ["Tryck på ditt tåg", "Du ser direkt hur mycket det ger."],
            ["Få pengarna på Swish", "Vi fyller i kravet och skickar det åt dig."],
          ].map(([title, body]) => (
            <div key={title}>
              <Heading>{title}</Heading>
              <Text>{body}</Text>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Så mycket ger en sen resa">
        <Tiers />
        <Text small className="mt-4">
          Räknat på ett 30-dagars Movingo mellan Uppsala och Stockholm.
        </Text>
      </Section>

      <Section title="Sträckor vi följer">
        <div className="t-routes">
          {popularRoutes.slice(0, 6).map((r) => (
            <Row key={`${r.from}-${r.to}`} to={routePath(r)} title={`${short(r.from)} och ${short(r.to)}`} />
          ))}
        </div>
        <Link to="/stracka" className="t-link">
          Alla sträckor
        </Link>
      </Section>

      <Section title="Byggt av en pendlare" split>
        <p className="t-heading" style={{ lineHeight: 1.4, fontWeight: 550 }}>
          Tågstrul började med en pendlare som tröttnade på att missa sina pengar. Reglerna fanns, men vem orkar hålla koll på varje resa och fylla i formulär? Det gör vi åt dig.
        </p>
        <Link to="/om" className="t-link mt-2">
          Mer om oss
        </Link>
      </Section>

      <Section title="Vanliga frågor" split>
        {homeFaq.map((f) => (
          <Faq key={f.question} question={f.question}>
            {f.answer}
          </Faq>
        ))}
      </Section>

      <Section title="Var ditt tåg sent?">
        <div style={{ maxWidth: 390 }}>
          <Btn onClick={onStart}>Välj en dag</Btn>
        </div>
      </Section>

      <SiteFooter />
    </>
  )
}
