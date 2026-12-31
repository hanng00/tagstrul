import { SEO } from "@/components/SEO"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { popularRoutes, stationToSlug } from "@/data/popular-routes"
import { LOGIN } from "@/lib/old-links"
import { useAuth } from "@/lib/queries"
import { Hero, ListCard, ListRow, Note, Page, PrimaryButton, PublicFooter, PublicHeader, Screen, Section } from "@/ds"

/** Every line with its own page, for search. */
export function RouteIndexPage() {
  const { isAuthenticated } = useAuth()
  return (
    <Page>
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
      <PublicHeader back={{ label: "Tågstrul", to: "/" }} action={isAuthenticated ? { label: "Dina dagar", to: "/" } : { label: "Logga in", to: LOGIN }} />
      <Hero title="Sträckor" lead="Hur tågen gått på de vanligaste pendlarsträckorna i Mälardalen, och vad en pendlare fått tillbaka." />
      <Screen>
        <Section title="Populära sträckor">
          <ListCard>
            {popularRoutes.map((r) => (
              <ListRow key={`${r.from}-${r.to}`} title={`${r.from} – ${r.to}`} subtitle="Förseningar och ersättning" to={`/stracka/${stationToSlug(r.from)}-till-${stationToSlug(r.to)}`} />
            ))}
          </ListCard>
        </Section>
        <Section title="Hittar du inte din sträcka?">
          <PrimaryButton to="/">Välj din sträcka</PrimaryButton>
          <Note>Se alla sena tåg de senaste 30 dagarna, mellan vilka två stationer du vill.</Note>
        </Section>
      </Screen>
      <PublicFooter />
    </Page>
  )
}
