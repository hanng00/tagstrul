import { SEO } from "@/components/SEO"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { blogPosts } from "@/data/blog-posts"
import { LOGIN } from "@/lib/old-links"
import { useAuth } from "@/lib/queries"
import { Hero, ListCard, ListRow, Page, PublicFooter, PublicHeader, Screen, Section, shortDate } from "@/ds"

export function BlogIndexPage() {
  const { isAuthenticated } = useAuth()
  return (
    <Page>
      <SEO
        title="Blogg"
        description="Guider och tips om tågersättning för Movingo-pendlare. Lär dig hur du får tillbaka pengar vid förseningar."
        canonical="/blogg"
      />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: "Blogg", url: "/blogg" },
        ]}
      />
      <PublicHeader back={{ label: "Tågstrul", to: "/" }} action={isAuthenticated ? { label: "Dina dagar", to: "/" } : { label: "Logga in", to: LOGIN }} />
      <Hero title="Blogg" lead="Guider och tips för dig som pendlar med Movingo och vill ha pengarna tillbaka när tåget är sent." />
      <Screen>
        <Section title="Artiklar">
          <ListCard>
            {blogPosts.map((post) => (
              <ListRow key={post.slug} title={post.title} subtitle={`${shortDate(post.date)} · ${post.readTime} · ${post.description}`} to={`/blogg/${post.slug}`} />
            ))}
          </ListCard>
        </Section>
      </Screen>
      <PublicFooter />
    </Page>
  )
}
