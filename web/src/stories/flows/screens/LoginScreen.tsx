import { useState } from "react"
import { useNavigate } from "react-router"
import { Mail } from "lucide-react"
import { useAuth } from "@/lib/queries"
import type { AuthSession } from "@/lib/auth"
import { Hero, InlineEditRow, ListCard, Note, PrimaryButton, PublicHeader, QuietButton, Screen, Section, StickyAction } from "../../ds"

/**
 * PROTOTYPE. Logga in: e-post, then the code from the e-mail. No password, no app to
 * download. In Storybook any code works. Then on to Kom igång (or Hem, if that's done).
 */
export function LoginScreen({ back }: { back?: { label: string; to: string } }) {
  const navigate = useNavigate()
  const { signIn, verifyOtp } = useAuth()
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [session, setSession] = useState<AuthSession | null>(null)
  const [busy, setBusy] = useState(false)
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim())

  async function sendCode() {
    setBusy(true)
    try {
      setSession(await signIn(email.trim().toLowerCase()))
    } finally {
      setBusy(false)
    }
  }
  async function logIn() {
    if (!session) return
    setBusy(true)
    try {
      await verifyOtp(session, code.trim())
      navigate("/start")
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PublicHeader back={back} />
      <Hero
        icon={<Mail className="size-6" />}
        title={session ? "Kolla din e-post" : "Logga in"}
        lead={session ? `Vi skickade en kod till ${session.email}.` : "Med e-post. Inget lösenord, ingen app att ladda ner."}
      />
      <Screen>
        <Section title={session ? "Koden" : "Din e-post"}>
          <ListCard>
            {session ? (
              <InlineEditRow key="code" live kind="number" label="Kod" value={code} onSave={setCode} placeholder="123456" />
            ) : (
              <InlineEditRow key="email" live kind="email" label="E-post" value={email} onSave={setEmail} placeholder="namn@exempel.se" />
            )}
          </ListCard>
          <Note>{session ? "Sex siffror från mejlet. I Storybook funkar vilken kod som helst." : "Har du inget konto skapar vi ett."}</Note>
        </Section>

        <StickyAction noTabBar>
          {session ? (
            <>
              <PrimaryButton disabled={code.trim().length < 4} loading={busy} onClick={logIn}>
                Logga in
              </PrimaryButton>
              <QuietButton onClick={() => (setSession(null), setCode(""))}>Byt e-post</QuietButton>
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
