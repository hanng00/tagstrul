import type { ReactNode } from "react"

const svg = (children: ReactNode, size = 16) => (
  <svg className="t-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

export type Status = "sent" | "paid" | "denied" | "other"

/** How far the money has come. The same icon in the month, on the day and on the train. */
export function StatusIcon({ status }: { status: Status }) {
  if (status === "paid") return svg(<path d="M4 13l5.5 5.5L20 6.5" />)
  if (status === "sent") return svg(<><circle cx="12" cy="12" r="9.5" /><path d="M12 6.5V12l3.5 2.5" /></>)
  if (status === "denied") return svg(<path d="M6 6l12 12M18 6L6 18" />)
  return svg(<circle cx="12" cy="12" r="5.5" />)
}

/** Inside the hours they usually travel. */
export const UsualIcon = () => svg(<path d="M4 8.5h15M15 4.5l4 4-4 4M20 15.5H5M9 11.5l-4 4 4 4" />, 18)

/** A Movingo card covers this, so it can be claimed. */
export const TicketIcon = () => (
  <svg className="t-ticket" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d="M3.5 7h17v3.2a2 2 0 0 0 0 3.6V17h-17v-3.2a2 2 0 0 0 0-3.6zM14.5 7.5v9" />
  </svg>
)
