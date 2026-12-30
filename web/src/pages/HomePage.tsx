import { FAQSchema, HowToSchema, OrganizationSchema, SoftwareApplicationSchema, WebSiteSchema } from "@/components/StructuredData"
import { SEO } from "@/components/SEO"
import { DaysApp } from "@/features/days/DaysApp"
import { homeFaq } from "@/features/days/HomeSections"
import type { Entry } from "@/features/days/state"
import type { TrainSource } from "@/features/days/trains"

/**
 * The new start page, not on tagstrul.se yet: LandingPage still is. The tool comes first and works
 * without an account. Below it, short sections for people and search engines.
 */
export function HomePage({ source, entry = "google" }: { source: TrainSource; entry?: Entry }) {
  return (
    <>
      <SEO canonical="/" />
      <OrganizationSchema />
      <WebSiteSchema />
      <SoftwareApplicationSchema />
      <HowToSchema />
      <FAQSchema items={homeFaq} />
      <DaysApp source={source} entry={entry} />
    </>
  )
}
