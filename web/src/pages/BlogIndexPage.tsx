import { SEO } from "@/components/SEO"
import { InfoPage } from "@/components/InfoPage"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { blogPosts } from "@/data/blog-posts"
import { Row } from "@/ds/day"

export function BlogIndexPage() {
  return (
    <>
      <SEO
        title="Guider"
        description="Guider och tips om tågersättning för Movingo-pendlare. Lär dig hur du får tillbaka pengar vid förseningar."
        canonical="/blogg"
      />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: "Guider", url: "/blogg" },
        ]}
      />
      <InfoPage name="guider" title="Guider" lead="Så får du tillbaka pengar när tåget är sent.">
        {blogPosts.map((post) => (
          <Row key={post.slug} to={`/blogg/${post.slug}`} title={<span className="t-heading">{post.title}</span>} note={`${post.readTime} att läsa`} />
        ))}
      </InfoPage>
    </>
  )
}
