import type { ReactNode } from "react"
import { Logo } from "@/components/Logo"
import { DayScreen, Head, Text, Title } from "@/ds/day"

const home = (
  <a href="/" aria-label="Tågstrul, till startsidan">
    <Logo />
  </a>
)

/** Something went wrong: what happened, and one or two ways on. Needs nothing else to work, so it can always be shown. */
export function Message({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <DayScreen name="message">
      <Head frame left={home} />
      <div className="t-page" role="alert">
        <div className="t-page-top">
          <Title>{title}</Title>
          {lead && <Text className="t-lead">{lead}</Text>}
          <div className="mt-8 grid gap-2.5">{children}</div>
        </div>
      </div>
    </DayScreen>
  )
}

/** The frame and quiet shapes where the page will be, so nothing jumps when it comes. */
export function Loading() {
  return (
    <DayScreen name="loading" wide>
      <Head frame left={home} />
      <div className="mt-7 grid w-full gap-4" style={{ maxWidth: 390 }} role="status" aria-label="Laddar">
        <i className="t-wait" style={{ height: 34, width: "80%" }} />
        <i className="t-wait" style={{ height: 64, width: "55%" }} />
        <i className="t-wait mt-3" style={{ height: 300 }} />
      </div>
    </DayScreen>
  )
}
