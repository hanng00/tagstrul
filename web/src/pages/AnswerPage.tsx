import { useState } from "react"
import { InfoPage, Section } from "@/components/InfoPage"
import { SEO } from "@/components/SEO"
import { BreadcrumbSchema, FAQSchema } from "@/components/StructuredData"
import { homeFaq } from "@/features/days/HomeSections"
import { cardPrice, COMMON_STATIONS, num, share, STATIONS } from "@/features/days/trains"
import { Btn, FactRow, Faq, Money, RoutePicker, Segments, Text } from "@/ds/day"

const WORDS: Record<string, string> = { 20: "Hälften av", 40: "Tre fjärdedelar av", 60: "Hela" }
const faq = [
  {
    question: "Var kommer beloppet ifrån?",
    answer: "Kortets pris delas med 30 för ett 30-dagarskort, 90 för 90 dagar och 365 för ett år. Köpte du kortet före 8 januari 2026 delas det med 22, 66 eller 264.",
  },
  ...["Om tåget blev inställt?", "Hur gamla resor kan jag kräva för?", "När kommer pengarna?", "Vilka biljetter och sträckor stöds?"].map((q) => homeFaq.find((f) => f.question === q)!),
]

/** "How much do I get?", answered for their own card before anything else. */
export function AnswerPage() {
  const [late, setLate] = useState("20")
  const [route, setRoute] = useState({ a: "Uppsala", b: "Stockholm" })
  const [price, setPrice] = useState(2560)
  const [editing, setEditing] = useState(false)
  const day = price / 30
  return (
    <>
      <SEO
        title="Så mycket får du när tåget är sent, med Movingo"
        description="Räkna ut ersättningen för ditt Movingo-kort: hälften av dagspriset vid 20 minuters försening, tre fjärdedelar vid 40 och hela vid 60. Ange vad kortet kostade och se beloppet direkt."
        canonical="/ersattning"
      />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: "Så mycket får du", url: "/ersattning" },
        ]}
      />
      <FAQSchema items={faq} />
      <InfoPage
        name="ersattning"
        title="Så mycket får du när tåget är sent"
        after={
          <Section title="Bra att veta" split>
            {faq.map((f) => (
              <Faq key={f.question} question={f.question}>
                {f.answer}
              </Faq>
            ))}
          </Section>
        }
      >
        <Segments value={late} onChange={setLate} options={[{ value: "20", label: "20 min" }, { value: "40", label: "40 min" }, { value: "60", label: "60 min" }]} />
        <div className="mt-7 mb-7">
          <Money value={Math.round(day * share(Number(late)))} />
          <Text className="mt-2">
            {WORDS[late]} dagspriset på kortet, som är {num(Math.round(day))} kr. För varje sen resa.
          </Text>
        </div>
        <RoutePicker
          {...route}
          stations={STATIONS}
          common={COMMON_STATIONS}
          onChange={(r) => {
            setRoute(r)
            setPrice(cardPrice(r.a, r.b))
          }}
        />
        <FactRow
          label="Ditt 30-dagarskort kostade"
          value={`${num(price)} kr`}
          raw={String(price)}
          inputMode="numeric"
          editing={editing}
          onEdit={() => setEditing(true)}
          onSave={(v) => {
            setPrice(Number.parseInt(v.replace(/\D/g, "")) || price)
            setEditing(false)
          }}
        />
        <div className="mt-7">
          <Btn to={`/?${new URLSearchParams({ fran: route.a, till: route.b })}`}>Se vilka tåg som var sena</Btn>
        </div>
      </InfoPage>
    </>
  )
}
