import { FAQSchema, HowToSchema, OrganizationSchema, SoftwareApplicationSchema, WebSiteSchema } from "@/components/StructuredData"
import { SEO } from "@/components/SEO"
import { DaysApp } from "@/features/days/DaysApp"
import { homeFaq } from "@/features/days/HomeSections"
import type { ComponentProps } from "react"

/** What search engines read about the start page. */
export function HomeSeo() {
  return (
    <>
      <SEO canonical="/" />
      <OrganizationSchema />
      <WebSiteSchema />
      <SoftwareApplicationSchema />
      <HowToSchema />
      <FAQSchema items={homeFaq} />
    </>
  )
}

/**
 * The start page on a given source of trains: the tool first, working without an account, and
 * below it short sections for people and search engines. StartPage gives it the real ones.
 */
export function HomePage(props: ComponentProps<typeof DaysApp>) {
  return (
    <>
      <HomeSeo />
      <DaysApp {...props} />
    </>
  )
}
