import { useEffect, useMemo, useState, type ReactNode } from "react"
import { useParams, useSearchParams } from "react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { Helmet } from "react-helmet-async"
import { AppChrome } from "@/components/AppLayout"
import { ProfilePage } from "@/pages/ProfilePage"
import { CommutePage } from "@/pages/trips/TripLogPage"
import { queryKeys } from "@/lib/queries"
import { seededClient } from "../seeded-client"
import { ProtoProvider } from "./ProtoProvider"
import { useProto } from "./data"
import { flowStarts, NavCtx, type Nav } from "./nav"
import { ProtoHome } from "./ProtoHome"
import { ProtoRoutes } from "./ProtoRoutes"
import { ProtoClaim } from "./ProtoClaim"
import { ProtoClaims } from "./ProtoClaims"
import { ProtoInvite } from "./ProtoInvite"
import { InviteeFlow } from "./InviteeFlow"
import { LockScreen } from "./LockScreen"

/**
 * A clickable prototype in one phone frame, at /storybook/flow/:start.
 * Screens are the app's own pages and parts, wired to in-memory sample data. Links inside
 * the frame move between screens here instead of leaving the preview.
 */

export function FlowFramePage() {
  const { start = "home" } = useParams()
  const [params] = useSearchParams()
  const noCards = params.get("cards") === "0" || start === "claim-no-card"
  const [stack, setStack] = useState<string[]>([flowStarts[start] ?? "/app"])
  const path = stack[stack.length - 1]

  const nav = useMemo<Nav>(
    () => ({
      path,
      go: (p) => setStack((s) => (p === "/app" || p === "/app/routes" || p === "/app/profile" ? [p] : [...s, p])),
      back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : ["/app"])),
    }),
    [path]
  )

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  return (
    <ProtoProvider noCards={noCards}>
      <NavCtx.Provider value={nav}>
        <Helmet>
          <meta name="robots" content="noindex" />
        </Helmet>
        <div
          onClickCapture={(e) => {
            const a = (e.target as HTMLElement).closest("a")
            if (!a) return
            e.preventDefault()
            const href = a.getAttribute("href") ?? ""
            if (href.startsWith("/")) nav.go(href)
          }}
        >
          <Screen path={path} />
        </div>
      </NavCtx.Provider>
    </ProtoProvider>
  )
}

function Screen({ path }: { path: string }) {
  const parts = path.split("?")[0].split("/").filter(Boolean)

  if (parts[0] === "lock") return <LockScreen kind={parts[1] as "delay" | "payout"} />
  if (parts[0] === "i") return <InviteeFlow code={parts[1]} />

  const [, section, id] = parts
  if (section === "claim") return <App tab="/app"><ProtoClaim delayIds={[decodeURIComponent(id)]} /></App>
  if (section === "claim-all") return <App tab="/app"><ProtoClaim /></App>
  if (section === "krav") return <App tab="/app"><ProtoClaims /></App>
  if (section === "invite") return <App tab="/app"><ProtoInvite /></App>
  if (section === "routes" && parts[3] === "trips") return <App tab="/app/routes"><Seeded><CommutePage routeId={id} tab="trips" /></Seeded></App>
  if (section === "routes") return <App tab="/app/routes"><ProtoRoutes /></App>
  if (section === "profile") return <App tab="/app/profile"><Seeded><ProfilePage /></Seeded></App>
  return <App tab="/app"><ProtoHome /></App>
}

function App({ tab, children }: { tab: string; children: ReactNode }) {
  return <AppChrome activeTab={tab}>{children}</AppChrome>
}

/** Real pages that read the query cache get one filled from the prototype's state. */
function Seeded({ children }: { children: ReactNode }) {
  const { cards } = useProto()
  const [client] = useState(() => seededClient("inbox"))
  client.setQueryData(queryKeys.movingoCards, cards)
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
