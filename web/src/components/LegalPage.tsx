import { SEO } from "@/components/SEO"
import { BreadcrumbSchema } from "@/components/StructuredData"
import { DetailRow, Hero, ListCard, Page, Prose, PublicFooter, PublicHeader, Screen } from "@/ds"

type ListItem = string | { bold: string; text: string }

type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: ListItem[] }
  | { type: "card"; title: string; description: string; details?: { label: string; value: string }[] }

export interface LegalSection {
  title: string
  content: ContentBlock[]
}

export interface LegalPageConfig {
  title: string
  description: string
  canonical: string
  lastUpdated?: string
  sections: LegalSection[]
}

function renderListItem(item: ListItem, index: number) {
  if (typeof item === "string") return <li key={index} dangerouslySetInnerHTML={{ __html: item }} />
  return (
    <li key={index}>
      <strong>{item.bold}:</strong> {item.text}
    </li>
  )
}

function renderContentBlock(block: ContentBlock, index: number) {
  switch (block.type) {
    case "paragraph":
      return <p key={index} dangerouslySetInnerHTML={{ __html: block.text }} />
    case "list":
      return <ul key={index}>{block.items.map(renderListItem)}</ul>
    case "card":
      return (
        <div key={index}>
          <h3>{block.title}</h3>
          <p>{block.description}</p>
          {block.details && (
            <ListCard>
              {block.details.map((d) => (
                <DetailRow key={d.label} label={d.label} value={d.value} />
              ))}
            </ListCard>
          )}
        </div>
      )
  }
}

/** Terms, privacy and cookies: the same page, filled from a config. */
export function LegalPage({ config }: { config: LegalPageConfig }) {
  const lastUpdated = config.lastUpdated || new Date().toLocaleDateString("sv-SE")
  return (
    <Page>
      <SEO title={config.title} description={config.description} canonical={config.canonical} />
      <BreadcrumbSchema
        items={[
          { name: "Hem", url: "/" },
          { name: config.title, url: config.canonical },
        ]}
      />
      <PublicHeader back={{ label: "Tågstrul", to: "/" }} />
      <Hero title={config.title} lead={`Senast uppdaterad ${lastUpdated}`} />
      <Screen>
        <article>
          <Prose>
            {config.sections.map((section) => (
              <section key={section.title}>
                <h2>{section.title}</h2>
                {section.content.map(renderContentBlock)}
              </section>
            ))}
          </Prose>
        </article>
      </Screen>
      <PublicFooter />
    </Page>
  )
}
