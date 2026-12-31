import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { Loading } from "@/components/Message"
import { InfoPage, Section } from "@/components/InfoPage"
import { SEO } from "@/components/SEO"
import { Btn, Money, Row, Text, TextLink } from "@/ds/day"
import { num } from "@/features/days/trains"
import { request, ApiError } from "@/lib/api-client"

interface AdminStats {
  users: { total: number; withRoutes: number; withMovingoCards: number; withOnboardingComplete: number }
  routes: { total: number; withDepartureTime: number; topStations: { station: string; count: number }[] }
  delays: {
    total: number
    claimable: number
    claimed: number
    dismissed: number
    cancelled: number
    byDelayTier: { tier20to39: number; tier40to59: number; tier60plus: number }
  }
  claims: { total: number; submitted: number; approved: number; rejected: number; totalEstimatedCompensation: number; totalActualCompensation: number }
  feedback: { total: number; recent: { message: string; email?: string; createdAt: string }[] }
  recentUsers: { email: string; createdAt: string; hasRoutes: boolean; hasMovingo: boolean; onboardingComplete: boolean }[]
  generatedAt: string
}

const day = (iso: string) => (iso ? new Date(iso).toLocaleDateString("sv-SE") : "")

/** What an admin page shows when its data didn't come. */
export function AdminFailed({ error, retry }: { error: unknown; retry: () => void }) {
  const forbidden = error instanceof ApiError && error.statusCode === 403
  return (
    <InfoPage name="admin-fel" title={forbidden ? "Kontot har inte adminbehörighet" : "Siffrorna kom inte fram"} lead={!forbidden && error instanceof Error ? error.message : undefined} full aside={!forbidden && <div className="mt-8" style={{ maxWidth: 390 }}><Btn onClick={retry}>Försök igen</Btn></div>} />
  )
}

/** A name and a number, and with `of` how big a part it is. */
function Count({ label, value, of }: { label: ReactNode; value: ReactNode; of?: [number, number] }) {
  return (
    <div className="t-count">
      <span>{label}</span>
      <b>{value}</b>
      {of && (
        <div className="t-meter" aria-hidden="true">
          <i style={{ width: `${of[1] ? (of[0] / of[1]) * 100 : 0}%` }} />
        </div>
      )}
    </div>
  )
}

/** How Tågstrul is doing: the money first, then the people, the claims and what they write to us. */
export function AdminPage() {
  const { data: s, error, refetch, isFetching } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: () => request<AdminStats>("/admin/stats"),
    staleTime: 0,
    retry: false,
  })
  if (error) return <AdminFailed error={error} retry={() => void refetch()} />
  if (!s) return <Loading />

  const { users, claims, delays } = s
  const step = (n: number) => ({ value: num(n), of: [n, users.total] as [number, number] })
  return (
    <>
      <SEO title="Admin" noindex />
      <InfoPage
        name="admin"
        title="Så går det"
        aside={
          <>
            <div className="mt-8">
              <Money value={claims.totalActualCompensation} />
              <Text className="mt-2">har användarna fått tillbaka, av {num(claims.totalEstimatedCompensation)} kr som är krävda.</Text>
            </div>
            <Text small className="mt-4">
              Hämtat {new Date(s.generatedAt).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" })}
            </Text>
            <TextLink onClick={() => void refetch()}>{isFetching ? "Hämtar" : "Hämta igen"}</TextLink>
          </>
        }
        after={
          <>
            <Section title="Krav" split>
              <Count label="Inskickade" value={num(claims.submitted)} />
              <Count label="Godkända" value={num(claims.approved)} />
              <Count label="Avslagna" value={num(claims.rejected)} />
            </Section>
            <Section title="Sena tåg" split>
              <Count label="20 till 39 min" value={num(delays.byDelayTier.tier20to39)} />
              <Count label="40 till 59 min" value={num(delays.byDelayTier.tier40to59)} />
              <Count label="60 min eller mer" value={num(delays.byDelayTier.tier60plus)} />
              <Count label="Inställda" value={num(delays.cancelled)} />
              <Count label="Krävda" value={num(delays.claimed)} />
              <Count label="Dolda" value={num(delays.dismissed)} />
            </Section>
            <Section title="Senaste användarna" split>
              {!s.recentUsers.length && <Text>Inga ännu.</Text>}
              {s.recentUsers.slice(0, 10).map((u) => (
                <Row key={u.email} title={u.email} note={[day(u.createdAt), u.hasRoutes && "sträcka", u.hasMovingo && "Movingo-kort"].filter(Boolean).join(", ")} />
              ))}
            </Section>
            {s.routes.topStations.length > 0 && (
              <Section title="Vanligaste stationerna" split>
                {s.routes.topStations.map((x) => (
                  <Count key={x.station} label={x.station} value={num(x.count)} of={[x.count, s.routes.topStations[0].count]} />
                ))}
              </Section>
            )}
            {s.feedback.total > 0 && (
              <Section title={`${s.feedback.total} har skrivit till oss`} split>
                {s.feedback.recent.map((f) => (
                  <div key={f.createdAt} className="t-said">
                    <p>{f.message}</p>
                    <Text small>{[f.email, day(f.createdAt)].filter(Boolean).join(", ")}</Text>
                  </div>
                ))}
              </Section>
            )}
          </>
        }
      >
        <Count label="Användare" {...step(users.total)} />
        <Count label="Har en sträcka" {...step(users.withRoutes)} />
        <Count label="Har ett Movingo-kort" {...step(users.withMovingoCards)} />
        <Count label="Har fyllt i allt" {...step(users.withOnboardingComplete)} />
        <Count label="Krav" value={num(claims.total)} />
        <Row to="/admin/data" title="Tågdata" note="Insamlingen, hämta dagar och titta på en sträcka" />
      </InfoPage>
    </>
  )
}
