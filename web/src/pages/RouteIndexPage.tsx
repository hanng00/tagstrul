import { SEO } from "@/components/SEO"
import { InfoPage } from "@/components/InfoPage"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { popularRoutes, routePath, short } from "@/data/popular-routes"
import { Btn, Heading, Row, Text } from "@/ds/day"

const starts = [...new Set(popularRoutes.map((r) => r.from))]

/** Every line with its own page, for search. */
export function RouteIndexPage() {
  return (
    <>
      <SEO
        title="Populära tågsträckor"
        description="Se förseningsstatistik och ersättningsmöjligheter för populära pendlarsträckor i Mälardalen. Stockholm, Uppsala, Västerås, Örebro och fler."
        canonical="/stracka"
      />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: "Sträckor", url: "/stracka" },
        ]}
      />
      <InfoPage
        name="strackor"
        title="Hur sent går ditt tåg?"
        lead="Välj din sträcka och se vad en pendlare fått tillbaka."
        aside={
          <div className="mt-8 hidden min-[900px]:block" style={{ maxWidth: 390 }}>
            <Other />
          </div>
        }
        after={
          <div className="mt-10 min-[900px]:hidden">
            <Other />
          </div>
        }
      >
        <div className="t-columns">
          {starts.map((from) => (
            <section key={from} className="mb-10">
              <Heading>{short(from)}</Heading>
              {popularRoutes
                .filter((r) => r.from === from)
                .map((r) => (
                  <Row
                    key={r.to}
                    to={routePath(r)}
                    title={
                      <>
                        <span className="sr-only">{short(from)} och </span>
                        {short(r.to)}
                      </>
                    }
                  />
                ))}
            </section>
          ))}
        </div>
      </InfoPage>
    </>
  )
}

function Other() {
  return (
    <>
      <Btn to="/" tone="quiet">
        Välj en annan sträcka
      </Btn>
      <Text small className="mt-3">
        I appen ser du alla sena tåg de senaste 30 dagarna.
      </Text>
    </>
  )
}
