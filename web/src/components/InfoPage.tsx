import type { ReactNode } from "react"
import { Link } from "react-router"
import { Logo } from "@/components/Logo"
import { TIERS } from "@/data/compensation"
import { popularRoutes, routePath, short } from "@/data/popular-routes"
import { DayScreen, FaintTrain, Head, Late, Text, Title } from "@/ds/day"
import { LOGIN } from "@/lib/old-links"
import { useAuth } from "@/lib/use-auth"

/**
 * A page to read, in the same frame as the app: the logo, the title, the content and the footer.
 * On a computer the title stays on the left while the content scrolls, unless `full`.
 */
export function InfoPage({ name, up, title, lead, aside, full, children, after }: { name: string; /** The page above this one. */ up?: { label: string; to: string }; title: ReactNode; lead?: ReactNode; /** Under the lead, like the button. */ aside?: ReactNode; full?: boolean; children?: ReactNode; /** Below both columns. */ after?: ReactNode }) {
  const { isAuthenticated } = useAuth()
  return (
    <DayScreen name={name} wide>
      <Head
        frame
        left={
          <Link to="/" aria-label="Tågstrul, till startsidan">
            <Logo />
          </Link>
        }
        right={isAuthenticated ? <Link to="/">Dina dagar</Link> : <Link to={LOGIN}>Logga in</Link>}
      />
      <div className="t-page" data-split={!full || undefined}>
        <div className="t-page-top">
          {up && (
            <Link className="t-up" to={up.to}>
              ‹ {up.label}
            </Link>
          )}
          <Title>{title}</Title>
          {lead && <Text className="t-lead">{lead}</Text>}
          {aside}
        </div>
        {children && <div className="t-body-part">{children}</div>}
      </div>
      {after}
      <SiteFooter />
    </DayScreen>
  )
}

/** One idea, with lots of air around it. `split` puts the title beside it on a computer. */
export function Section({ title, split, children }: { title: string; split?: boolean; children: ReactNode }) {
  return (
    <section className="t-section" data-split={split || undefined}>
      <Title as="h2" size="md">
        {title}
      </Title>
      <div>{children}</div>
    </section>
  )
}

/** How often one train has been late. */
export function Often({ time, to, n, of }: { time: string; to: string; n: number; of: number }) {
  return (
    <div className="t-often">
      <b>{time}</b>
      <span>till {to}</span>
      <span className="t-late" data-weight="2">
        {n} av {of}
      </span>
      <div className="t-meter" aria-hidden="true">
        <i style={{ width: `${(n / of) * 100}%` }} />
      </div>
    </div>
  )
}

/** What a late trip gives, in kronor on the example card or as a share of any card. */
export function Tiers({ share }: { share?: boolean }) {
  return (
    <div className="t-tiers">
      {TIERS.map((t) => (
        <div key={t.percent} className="t-tier">
          <Late minutes={Number.parseInt(t.minutes)}>{Number.parseInt(t.minutes)} min sent</Late>
          <b>{share ? `${t.percent} %` : `${t.exampleKr} kr`}</b>
        </div>
      ))}
    </div>
  )
}

export function SiteFooter() {
  return (
    <footer className="t-footer">
      <FaintTrain />
      <nav aria-label="Sträckor">
        <h2>Sträckor</h2>
        {popularRoutes.slice(0, 3).map((r) => (
          <Link key={`${r.from}-${r.to}`} to={routePath(r)}>
            {short(r.from)}–{short(r.to)}
          </Link>
        ))}
        <Link to="/stracka">Oftast sena</Link>
      </nav>
      <nav aria-label="Tågstrul">
        <h2>Tågstrul</h2>
        <Link to="/ersattning">Så mycket får du</Link>
        <Link to="/om">Om oss</Link>
        <Link to="/om#kontakt">Kontakt</Link>
      </nav>
      <nav aria-label="Villkor">
        <h2>Villkor</h2>
        <Link to="/villkor">Villkor</Link>
        <Link to="/integritet">Integritet</Link>
        <Link to="/cookies">Cookies</Link>
      </nav>
    </footer>
  )
}
