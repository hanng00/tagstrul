import { Helmet } from "react-helmet-async"

interface SEOProps {
  title?: string
  description?: string
  canonical?: string
  ogImage?: string
  ogType?: "website" | "article"
  noindex?: boolean
}

const SITE_NAME = "Tågstrul"
const DEFAULT_TITLE = "Tågstrul — Ersättning för Movingo-pendlare"
const DEFAULT_DESCRIPTION =
  "Har du Movingo-kort? Vi bevakar dina Mälartåg-resor och hjälper dig kräva ersättning vid förseningar. Du får pengar tillbaka redan vid 20 min försening."
/** What the preview of a shared link says. Keep it the same as in index.html. */
const SHARE_TITLE = "Få pengar tillbaka för sena tåg"
const SHARE_DESCRIPTION =
  "Har du Movingo? Välj dagen du åkte och tryck på ditt tåg, så fyller vi i kravet. Pengarna kommer på Swish. Gratis."
const SITE_URL = "https://tagstrul.se"
const OG_IMAGE = `${SITE_URL}/og-image.png?v=2`

export function SEO({
  title,
  description,
  canonical,
  ogImage = OG_IMAGE,
  ogType = "website",
  noindex = false,
}: SEOProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE
  const shareTitle = title ? fullTitle : SHARE_TITLE
  const shareDescription = description ?? SHARE_DESCRIPTION
  const canonicalUrl = canonical ? `${SITE_URL}${canonical}` : undefined

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description ?? DEFAULT_DESCRIPTION} />

      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}

      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={shareTitle} />
      <meta property="og:description" content={shareDescription} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content="sv_SE" />
      <meta property="og:site_name" content={SITE_NAME} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={shareTitle} />
      <meta name="twitter:description" content={shareDescription} />
      <meta name="twitter:image" content={ogImage} />
    </Helmet>
  )
}

export { SITE_URL, SITE_NAME, DEFAULT_DESCRIPTION }
