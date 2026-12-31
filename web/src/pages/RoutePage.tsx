import { useMemo } from "react"
import { useParams } from "react-router"
import { SEO } from "@/components/SEO"
import { BreadcrumbSchema, FAQSchema } from "@/components/StructuredData"
import { stationToSlug } from "@/data/popular-routes"
import { homeFaq } from "@/features/days/HomeSections"
import { fullName, STATIONS } from "@/features/days/trains"
import { NotFoundPage } from "./NotFoundPage"
import { StartPage } from "./StartPage"

/** Both "uppsala-c", which our addresses use, and "uppsala". */
const stations = new Map(STATIONS.flatMap((s) => [[stationToSlug(s), s], [stationToSlug(fullName(s)), s]]))

/**
 * One line's page: the app, opened on that line. What's its own is the amount, the calendar and which
 * trains are late most often, so someone from Google and someone who scanned a poster can start at once.
 */
export function RoutePage() {
  const { route = "" } = useParams<{ route: string }>()
  const [a, b] = route.split("-till-").map((slug) => stations.get(slug))
  const link = useMemo(() => (a && b && a !== b ? { a, b } : null), [a, b])
  if (!link) return <NotFoundPage title="Den sträckan har vi inte" lead="Vi följer tågen där Movingo gäller. Välj en sträcka i listan." to="/stracka" action="Se alla sträckor" />

  const canonical = `/stracka/${stationToSlug(fullName(link.a))}-till-${stationToSlug(fullName(link.b))}`
  return (
    <StartPage
      route={link}
      seo={
        <>
          <SEO
            title={`Sena tåg ${link.a}–${link.b}: få pengar tillbaka`}
            description={`Se vilka tåg mellan ${link.a} och ${link.b} som var sena eller inställda de senaste 30 dagarna, och vad du får tillbaka på ditt Movingo-kort. Välj dagen du åkte, så fyller vi i kravet.`}
            canonical={canonical}
          />
          <BreadcrumbSchema
            items={[
              { name: "Hem", url: "/" },
              { name: "Sträckor", url: "/stracka" },
              { name: `${link.a}–${link.b}`, url: canonical },
            ]}
          />
          <FAQSchema items={homeFaq} />
        </>
      }
    />
  )
}
