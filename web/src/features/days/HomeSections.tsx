import { Link } from "react-router"
import { Faq, Heading, Text } from "@/ds/day"
import { Section, SiteFooter, Tiers } from "@/components/InfoPage"

/** Short answers, also for search engines. */
// eslint-disable-next-line react-refresh/only-export-components
export const homeFaq = [
  { question: "Hur mycket får jag?", answer: "Hälften av dagens kortpris vid 20 minuter, tre fjärdedelar vid 40 och hela vid 60. Dagens kortpris är vad kortet kostade delat med antalet dagar." },
  { question: "Om tåget blev inställt?", answer: "Vi räknar med att du tog nästa tåg som gick. Tog du ett annat ändrar du det med ett tryck." },
  { question: "Hur gamla resor kan jag kräva för?", answer: "Resor från de senaste 30 dagarna." },
  { question: "När kommer pengarna?", answer: "Oftast inom 2 till 4 veckor, direkt till ditt Swish." },
  { question: "Vilka biljetter och sträckor stöds?", answer: "Movingo-kort, på Mälartåg och på SJ-tågen där kortet gäller (t.ex. Uppsala–Stockholm, Enköping–Stockholm, Eskilstuna–Stockholm). Enkelbiljetter, Tåg i Bergslagen och lokaltrafik stöds inte." },
  { question: "Vad kostar det?", answer: "Ingenting, och alla pengar du får tillbaka är dina. Längre fram kan du kanske ge en frivillig gåva, om du vill stötta oss." },
  { question: "Är mina uppgifter säkra?", answer: "Vi lagrar endast det som krävs för att skicka in krav. Vi säljer aldrig din data och du kan radera ditt konto när som helst." },
]

/**
 * The homepage below the tool: how it works, why it exists, questions.
 * One idea each. What pays how much is on /ersattning, and who we are on Om oss.
 */
export function HomeSections() {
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

      <Section title="Byggt av en pendlare" split>
        <p className="t-heading" style={{ lineHeight: 1.4, fontWeight: 550 }}>
          Tågstrul började med en pendlare som tröttnade på att missa sina pengar. Nu håller vi koll på tågen och fyller i kravet åt dig.
        </p>
        <Link to="/om" className="t-link mt-2">
          Mer om oss
        </Link>
      </Section>

      <Section title="Vanliga frågor" split>
        {homeFaq.map((f) => (
          <Faq key={f.question} question={f.question}>
            {f.answer}
            {f === homeFaq[0] && (
              <div className="mt-2 text-foreground">
                <Tiers />
                <Text small className="mt-3">
                  Räknat på ett 30-dagars Movingo mellan Uppsala och Stockholm.
                </Text>
              </div>
            )}
          </Faq>
        ))}
      </Section>

      <SiteFooter />
    </>
  )
}
