import type { ReactNode } from "react"
import { Link } from "react-router"
import { Btn, Faq, Heading, Late, Row, Text, Title } from "@/ds/day"
import { TIERS } from "@/data/compensation"
import { faqItems } from "@/data/faq"
import { blogPosts } from "@/data/blog-posts"
import { popularRoutes, stationToSlug } from "@/data/popular-routes"

const short = (station: string) => station.replace(/ C$/, "")

/** Short answers. The ones about tickets and data are today's wording, word for word. */
const today = (q: string) => faqItems.find((f) => f.question === q)?.answer ?? ""
// eslint-disable-next-line react-refresh/only-export-components
export const homeFaq = [
  { question: "Hur mycket får jag?", answer: "Hälften av dagens kortpris vid 20 minuter, tre fjärdedelar vid 40 och hela vid 60. Dagens kortpris är vad kortet kostade delat med antalet dagar." },
  { question: "Om tåget blev inställt?", answer: "Vi räknar med att du tog nästa tåg som gick. Tog du ett annat ändrar du det med ett tryck." },
  { question: "Hur gamla resor kan jag kräva för?", answer: "Resor från de senaste 30 dagarna." },
  { question: "När kommer pengarna?", answer: "Oftast inom 2 till 4 veckor, direkt till ditt Swish." },
  { question: "Vilka biljetter och sträckor stöds?", answer: today("Vilka biljetter och sträckor stöds?") },
  { question: "Är tjänsten gratis?", answer: "Ja. Vi tar ingen del av dina pengar, varken nu eller senare. Tågstrul drivs med frivilliga gåvor." },
  { question: "Är mina uppgifter säkra?", answer: today("Är mina uppgifter säkra?") },
]

function Section({ title, split, children }: { title: string; split?: boolean; children: ReactNode }) {
  return (
    <section className="t-section" data-split={split || undefined}>
      <Title as="h2" size="md">
        {title}
      </Title>
      <div>{children}</div>
    </section>
  )
}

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
        <div className="t-tiers">
          {TIERS.map((t) => (
            <div key={t.percent} className="t-tier">
              <Late minutes={Number.parseInt(t.minutes)}>{Number.parseInt(t.minutes)} min sent</Late>
              <b>{t.exampleKr} kr</b>
            </div>
          ))}
        </div>
        <Text small className="mt-4">
          Räknat på ett 30-dagars Movingo mellan Uppsala och Stockholm.
        </Text>
      </Section>

      <Section title="Sträckor vi följer">
        <div className="t-routes">
          {popularRoutes.slice(0, 6).map((r) => (
            <Link key={`${r.from}-${r.to}`} to={`/stracka/${stationToSlug(r.from)}-till-${stationToSlug(r.to)}`} className="block">
              <Row title={`${short(r.from)} och ${short(r.to)}`} end={<i className="t-chevron" />} />
            </Link>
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

      <footer className="t-footer">
        <nav aria-label="Sträckor">
          <h2>Sträckor</h2>
          {popularRoutes.slice(0, 4).map((r) => (
            <Link key={`${r.from}-${r.to}`} to={`/stracka/${stationToSlug(r.from)}-till-${stationToSlug(r.to)}`}>
              {short(r.from)}–{short(r.to)}
            </Link>
          ))}
        </nav>
        <nav aria-label="Guider">
          <h2>Guider</h2>
          {blogPosts.map((p, i) => (
            <Link key={p.slug} to={`/blogg/${p.slug}`}>
              {["Movingo-ersättning", "Hur mycket får jag?", "Vanliga förseningar"][i] ?? p.title}
            </Link>
          ))}
        </nav>
        <nav aria-label="Tågstrul">
          <h2>Tågstrul</h2>
          <Link to="/om">Om oss</Link>
          <Link to="/om">Kontakt</Link>
        </nav>
        <nav aria-label="Villkor">
          <h2>Villkor</h2>
          <Link to="/villkor">Villkor</Link>
          <Link to="/integritet">Integritet</Link>
          <Link to="/cookies">Cookies</Link>
        </nav>
      </footer>
    </>
  )
}
