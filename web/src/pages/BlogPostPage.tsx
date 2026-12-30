import { useParams } from "react-router"
import { SEO } from "@/components/SEO"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { EXAMPLE_CARD, TIERS } from "@/data/compensation"
import { blogPosts } from "@/data/blog-posts"
import { useAuth } from "@/lib/queries"
import { EmptyState, Hero, Note, Page, PrimaryButton, Prose, PublicFooter, PublicHeader, Screen, Section } from "@/ds"

const [low, mid, high] = TIERS
const cardPrice = `${EXAMPLE_CARD.price.toLocaleString("sv-SE")} kr`

interface BlogContent {
  title: string
  description: string
  date: string
  readTime: string
  content: React.ReactNode
}

const blogContent: Record<string, BlogContent> = {
  "movingo-ersattning-guide": {
    title: "Movingo-ersättning: Komplett guide för pendlare",
    description:
      "Allt du behöver veta om ersättning vid förseningar med Movingo-kort. Regler, belopp och hur du kräver tillbaka pengar.",
    date: "2026-03-20",
    readTime: "5 min",
    content: (
      <>
        <p>
          Pendlar du med Movingo-kort i Mälardalen? Då har du rätt till ersättning när tågen är
          försenade — men de flesta missar att kräva tillbaka pengarna. I den här guiden går vi
          igenom allt du behöver veta.
        </p>

        <h2>Vad är Movingo?</h2>
        <p>
          Movingo är ett periodkort för kollektivtrafik i Mälardalen. Kortet gäller på Mälartåg,
          SL, UL och flera andra trafikbolag. Du köper kortet för en månad, 90 dagar eller ett år.
        </p>

        <h2>När har jag rätt till ersättning?</h2>
        <p>
          Med Movingo-kort har du rätt till ersättning redan vid <strong>20 minuters försening</strong>.
          Det är betydligt bättre än vanliga tågbiljetter där gränsen ofta är 60 minuter.
        </p>
        <p>Ersättningen gäller för:</p>
        <ul>
          <li>Förseningar på 20 minuter eller mer</li>
          <li>Inställda avgångar</li>
          <li>Missade anslutningar på grund av försening</li>
        </ul>

        <h2>Hur mycket får jag?</h2>
        <p>Ersättningen är en andel av kortets snittpris per resa, och beror på hur sent tåget var:</p>
        <ul>
          <li><strong>20–39 min:</strong> 50 % av snittpriset</li>
          <li><strong>40–59 min:</strong> 75 % av snittpriset</li>
          <li><strong>60+ min eller inställt:</strong> 100 % av snittpriset</li>
        </ul>
        <p>
          Snittpriset är kortets pris delat med antalet dagar. Ett 30-dagarskort för {cardPrice} ger
          ett snittpris på cirka {high.exampleKr} kr per resa.
        </p>

        <h2>Hur kräver jag ersättning?</h2>
        <p>
          Traditionellt behöver du fylla i ett formulär hos Mälartåg eller SJ och ange datum,
          avgångstid, sträcka och ditt kortnummer. Det tar tid och de flesta glömmer bort det.
        </p>
        <p>
          Med <strong>Tågstrul</strong> slipper du det. Vi bevakar dina resor automatiskt och
          meddelar dig när du har rätt till ersättning. Du trycker på en knapp så skickas kravet in.
        </p>

        <h2>Tips för att maximera ersättningen</h2>
        <ul>
          <li>Registrera ditt Movingo-kort i Tågstrul direkt</li>
          <li>Lägg in alla sträckor du pendlar regelbundet</li>
          <li>Kräv ersättning inom 60 dagar från resan</li>
          <li>Spara ditt kortnummer — det är allt du behöver</li>
        </ul>
      </>
    ),
  },
  "hur-mycket-ersattning-forsening": {
    title: "Hur mycket ersättning får jag vid tågförsening?",
    description:
      "Ersättningsnivåer för Movingo-kort: 50 % av snittpriset per resa vid 20 min, 75 % vid 40 min, 100 % vid 60+ min. Se exakt vad du har rätt till.",
    date: "2026-03-18",
    readTime: "4 min",
    content: (
      <>
        <p>
          En av de vanligaste frågorna vi får är "hur mycket pengar får jag tillbaka?". Svaret
          beror på hur långt tåget var försenat och vilken typ av kort du har.
        </p>

        <h2>Ersättningsnivåer för Movingo-kort</h2>
        <p>
          Movingo har ett av de bästa ersättningssystemen för pendlare. Du får ersättning redan
          vid 20 minuters försening:
        </p>

        <table>
          <thead>
            <tr>
              <th>Försening</th>
              <th>Ersättning</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>20–39 minuter</td>
              <td>50 % av snittpriset per resa</td>
            </tr>
            <tr>
              <td>40–59 minuter</td>
              <td>75 % av snittpriset per resa</td>
            </tr>
            <tr>
              <td>60+ minuter</td>
              <td>100 % av snittpriset per resa</td>
            </tr>
            <tr>
              <td>Inställd avgång</td>
              <td>100 % av snittpriset per resa</td>
            </tr>
          </tbody>
        </table>

        <h2>Vad är snittpriset per resa?</h2>
        <p>
          Snittpriset är kortets pris delat med ett antal dagar, som beror på när du köpte kortet:
        </p>
        <ul>
          <li><strong>30 dagar:</strong> delat med 30 (22 om du köpte det före 8 januari 2026)</li>
          <li><strong>90 dagar:</strong> delat med 90 (66 före 8 januari 2026)</li>
          <li><strong>År:</strong> delat med 365 (264 före 8 januari 2026)</li>
        </ul>

        <h2>Räkneexempel</h2>
        <p>
          Du har ett 30-dagarskort på Uppsala–Stockholm för {cardPrice}, och tåget är 45 minuter
          försenat. Då får du cirka {mid.exampleKr} kr. Hade tåget varit 65 minuter försenat hade du
          fått hela snittpriset, cirka {high.exampleKr} kr.
        </p>
        <p>
          Drabbas du av en 20-minutersförsening i veckan blir det {low.exampleKr} kr × 52 veckor ={" "}
          <strong>{(low.exampleKr * 52).toLocaleString("sv-SE")} kr per år</strong> som du kan kräva tillbaka.
        </p>

        <h2>Varför missar folk ersättning?</h2>
        <p>
          De flesta vet inte att de har rätt till ersättning, eller tycker det är för krångligt
          att fylla i formulär. Med Tågstrul löser vi det — vi bevakar dina resor och gör det
          enkelt att kräva tillbaka pengarna.
        </p>
      </>
    ),
  },
  "vanligaste-forseningarna-malardalen": {
    title: "Vanligaste förseningarna i Mälardalen 2026",
    description:
      "Statistik över vilka sträckor som drabbas mest av förseningar. Stockholm-Uppsala toppar listan.",
    date: "2026-03-15",
    readTime: "3 min",
    content: (
      <>
        <p>
          Vi har analyserat förseningsdata för Mälartåg under 2026 och sammanställt vilka
          sträckor som drabbas mest. Resultatet är kanske inte förvånande för dig som pendlar.
        </p>

        <h2>Topp 5 mest försenade sträckor</h2>
        <ol>
          <li>
            <strong>Stockholm C – Uppsala C</strong>
            <br />
            Den mest trafikerade sträckan är också den mest försenade. Hög belastning och
            många tåg på samma spår leder till kedjereaktioner vid minsta störning.
          </li>
          <li>
            <strong>Stockholm C – Västerås C</strong>
            <br />
            Långa sträckor med få alternativa spår gör att förseningar sprider sig snabbt.
          </li>
          <li>
            <strong>Uppsala C – Arlanda C</strong>
            <br />
            Flygplatsresenärer drabbas hårt — en försening här kan betyda missat flyg.
          </li>
          <li>
            <strong>Stockholm C – Eskilstuna C</strong>
            <br />
            Populär pendlarsträcka med regelbundna förseningar, särskilt under rusningstid.
          </li>
          <li>
            <strong>Västerås C – Eskilstuna C</strong>
            <br />
            Kortare sträcka men drabbas ofta av förseningar från Stockholm-trafiken.
          </li>
        </ol>

        <h2>När är det värst?</h2>
        <p>
          Förseningarna är vanligast under:
        </p>
        <ul>
          <li><strong>Morgonrusning (07:00–09:00):</strong> Flest tåg, högst belastning</li>
          <li><strong>Eftermiddagsrusning (16:00–18:00):</strong> Samma problem</li>
          <li><strong>Vintermånaderna:</strong> Snö, is och kyla orsakar tekniska problem</li>
          <li><strong>Måndagar:</strong> Uppstartsproblem efter helgen</li>
        </ul>

        <h2>Vad kan du göra?</h2>
        <p>
          Du kan inte förhindra förseningarna, men du kan se till att få ersättning för dem.
          Med Movingo-kort har du rätt till pengar tillbaka redan vid 20 minuters försening.
        </p>
        <p>
          Registrera dig på Tågstrul så bevakar vi dina resor och meddelar dig automatiskt
          när du kan kräva ersättning.
        </p>
      </>
    ),
  },
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>()
  const { isAuthenticated } = useAuth()
  const post = slug ? blogContent[slug] : null
  const postMeta = blogPosts.find((p) => p.slug === slug)
  const header = <PublicHeader back={{ label: "Blogg", to: "/blogg" }} action={isAuthenticated ? { label: "Till appen", to: "/app" } : { label: "Logga in", to: "/login" }} />

  if (!post || !postMeta) {
    return (
      <Page>
        <SEO title="Artikel hittades inte" noindex />
        {header}
        <Screen>
          <Section title="Bloggen">
            <EmptyState title="Artikeln finns inte" action={<PrimaryButton to="/blogg">Till bloggen</PrimaryButton>} />
          </Section>
        </Screen>
      </Page>
    )
  }

  const date = new Date(post.date).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" })
  return (
    <Page>
      <SEO title={post.title} description={post.description} canonical={`/blogg/${slug}`} ogType="article" />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: "Blogg", url: "/blogg" },
          { name: post.title, url: `/blogg/${slug}` },
        ]}
      />
      {header}
      <Hero eyebrow={`${date} · ${post.readTime}`} title={post.title} lead={post.description} />
      <Screen>
        <article>
          <Prose>{post.content}</Prose>
        </article>
        <Section title="Få pengarna utan att tänka på det">
          <PrimaryButton to={isAuthenticated ? "/app" : "/login"}>{isAuthenticated ? "Till appen" : "Kom igång gratis"}</PrimaryButton>
          <Note>Lägg in ditt Movingo-kort, så bevakar vi tågen och fyller i kravet när de är sena.</Note>
        </Section>
      </Screen>
      <PublicFooter />
    </Page>
  )
}
