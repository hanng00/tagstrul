import { useState } from "react"
import { Navigate, useLocation, useNavigate } from "react-router"
import { Mail } from "lucide-react"
import { useAuth } from "@/lib/queries"
import type { AuthSession } from "@/lib/auth"
import { Hero, InlineEditRow, ListCard, Note, PrimaryButton, PublicHeader, QuietButton, Screen, Section, StickyAction } from "@/ds"

/**
 * Logga in: e-post, then the code from the e-mail. No password, no app to download. A new
 * address confirms the account with a first code, then logs in with a second. Then on to
 * Kom igång (or Hem, if that's done), carrying any commute picked on the start page.
 */
export function LoginScreen({ back = { label: "Tågstrul", to: "/" } }: { back?: { label: string; to: string } }) {
  const navigate = useNavigate()
  const { search } = useLocation()
  const { signIn, verifyOtp, confirmAccount, isAuthenticated } = useAuth()
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [session, setSession] = useState<AuthSession | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim())

  async function sendCode() {
    setBusy(true)
    setError(null)
    try {
      setSession(await signIn(email.trim().toLowerCase()))
    } catch {
      setError("Kunde inte skicka koden. Försök igen.")
    } finally {
      setBusy(false)
    }
  }
  async function logIn() {
    if (!session) return
    setBusy(true)
    setError(null)
    try {
      if (session.type === "confirm_signup") {
        setSession(await confirmAccount(session, code.trim()))
        setCode("")
        setConfirmed(true)
        return
      }
      await verifyOtp(session, code.trim())
      navigate(`/onboarding${search}`, { replace: true })
    } catch {
      setError("Fel kod. Försök igen.")
    } finally {
      setBusy(false)
    }
  }

  // Already signed in (a link to /login, or back from the app): on to the app.
  if (isAuthenticated && !session && !busy) return <Navigate to={`/onboarding${search}`} replace />

  return (
    <>
      <PublicHeader back={back} />
      <Hero
        icon={<Mail className="size-6" />}
        title={session ? "Kolla din e-post" : "Logga in"}
        lead={
          !session
            ? "Med e-post. Inget lösenord, ingen app att ladda ner."
            : confirmed
              ? `Kontot är klart. Vi skickade en ny kod till ${session.email}.`
              : `Vi skickade en kod till ${session.email}.`
        }
      />
      <Screen>
        <Section title={session ? "Koden" : "Din e-post"}>
          <ListCard>
            {session ? (
              <InlineEditRow key={`code-${confirmed}`} live kind="number" label="Kod" value={code} onSave={setCode} placeholder="123456" />
            ) : (
              <InlineEditRow key="email" live kind="email" label="E-post" value={email} onSave={setEmail} placeholder="namn@exempel.se" />
            )}
          </ListCard>
          <Note>{error ?? (session ? "Sex siffror från mejlet. Kolla skräpposten om det dröjer." : "Har du inget konto skapar vi ett.")}</Note>
        </Section>

        <StickyAction noTabBar>
          {session ? (
            <>
              <PrimaryButton disabled={code.trim().length < 4} loading={busy} onClick={logIn}>
                Logga in
              </PrimaryButton>
              <QuietButton onClick={() => (setSession(null), setCode(""), setConfirmed(false), setError(null))}>Byt e-post</QuietButton>
            </>
          ) : (
            <PrimaryButton disabled={!emailOk} loading={busy} onClick={sendCode}>
              Skicka kod
            </PrimaryButton>
          )}
        </StickyAction>
      </Screen>
    </>
  )
}
