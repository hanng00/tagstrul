import { createContext, useContext } from "react"

export interface Nav {
  path: string
  go: (path: string) => void
  back: () => void
}

export const NavCtx = createContext<Nav>({ path: "/app", go: () => {}, back: () => {} })
export const useNav = () => useContext(NavCtx)

export const flowStarts: Record<string, string> = {
  home: "/app",
  "claim-notification": "/lock/delay",
  "claim-no-card": "/app/claim/d1",
  payout: "/lock/payout",
  routes: "/app/routes",
  inviter: "/app/invite",
  invitee: "/i/hannes-817",
}

