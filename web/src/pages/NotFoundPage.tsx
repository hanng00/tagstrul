import { InfoPage } from "@/components/InfoPage"
import { SEO } from "@/components/SEO"
import { Btn } from "@/ds/day"

/** An address with nothing on it, and the way on from there. */
export function NotFoundPage({ title = "Den sidan finns inte", lead = "Länken kan vara gammal. Dina sena tåg hittar du på startsidan.", to = "/", action = "Till startsidan" }: { title?: string; lead?: string; to?: string; action?: string }) {
  return (
    <>
      <SEO title={title} noindex />
      <InfoPage
        name="saknas"
        title={title}
        lead={lead}
        full
        aside={
          <div className="mt-8" style={{ maxWidth: 390 }}>
            <Btn to={to}>{action}</Btn>
          </div>
        }
      />
    </>
  )
}
