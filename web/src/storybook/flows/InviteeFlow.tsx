import { useState, type ReactNode } from "react"
import { ArrowLeft, Check, Eye, Send, Wallet } from "lucide-react"
import { Logo } from "@/components/Logo"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { formatKr } from "@/pages/home/format"
import { liveTrains, useInvite } from "./invite"
import { AddCard, TrainCard } from "./ProtoClaim"
import { primaryButton } from "./parts"
import { windowLabel } from "./data"

type Step = "landing" | "email" | "code" | "card" | "done"
const ORDER: Step[] = ["email", "code", "card"]

/**
 * What the colleague sees after tapping the link in the work chat. It opens on their train
 * and their money, not on the app. Signing up is three short steps, and the claim for this
 * very train is waiting at the end.
 */
export function InviteeFlow({ code }: { code?: string }) {
  void code
  const [invite] = useInvite("invitee")
  const [step, setStep] = useState<Step>("landing")
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [card, setCard] = useState<string | null>(null)
  const [swish, setSwish] = useState("")
  const [watchHome, setWatchHome] = useState(true)
  const train = liveTrains.find((t) => t.delayId === invite.trainId)
  const amount = train?.estimatedCompensation

  const index = ORDER.indexOf(step)
  const prev = step === "email" ? "landing" : ORDER[index - 1]

  return (
    <div className="mx-auto flex min-h-svh max-w-lg flex-col bg-background">
      <header className="app-padding flex h-14 items-center justify-between">
        {step === "landing" || step === "done" ? (
          <Logo size="small" />
        ) : (
          <button onClick={() => setStep(prev)} aria-label="Tillbaka" className="-ml-2 flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
            <ArrowLeft className="size-5" />
          </button>
        )}
        {index >= 0 && (
          <div className="flex w-28 gap-1.5">
            {ORDER.map((s, i) => (
              <span key={s} className={cn("h-1.5 flex-1 rounded-full", i <= index ? "bg-foreground" : "bg-muted")} />
            ))}
          </div>
        )}
      </header>

      {step === "landing" && (
        <>
          <div className="app-padding flex flex-col pt-4 pb-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-[15px] font-bold text-primary">
                {invite.from[0]}
              </span>
              <p className="text-[15px] text-muted-foreground">
                <span className="font-semibold text-foreground">{invite.from}</span> skickade det här till dig
              </p>
            </div>

            <h1 className="mt-5 text-[34px] leading-[1.1] font-extrabold tracking-tight">
              {train ? (
                <>
                  Ditt tåg är {train.delayMinutes} min sent. Du kan få{" "}
                  <span className="text-primary">{formatKr(train.estimatedCompensation)}</span> tillbaka.
                </>
              ) : (
                <>Få tillbaka pengar när tåget är sent.</>
              )}
            </h1>
            <p className="mt-2 text-[17px] text-muted-foreground">
              {train
                ? "Med Movingo har du rätt till ersättning när tåget är minst 20 minuter sent. De flesta kräver aldrig."
                : "Tågstrul kollar varje tåg du tar med Movingo och kräver pengarna åt dig när det är sent."}
            </p>

            {train && (
              <div className="mt-6">
                <p className="mb-2 flex items-center gap-1.5 px-1 text-[13px] font-semibold text-destructive">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-destructive" />
                  </span>
                  Just nu, enligt Trafikverket
                </p>
                <TrainCard trip={train} />
              </div>
            )}

            <ol className="mt-6 space-y-3 rounded-2xl bg-card p-4">
              <How icon={Eye} title="Vi ser förseningen" text="Varje tåg du tar, från Trafikverkets data." />
              <How icon={Send} title="Vi skickar kravet" text="Ifyllt åt dig. Du godkänner med ett tryck." />
              <How icon={Wallet} title="Pengarna på Swish" text="Från Mälardalstrafik eller SJ, direkt till dig." />
            </ol>

            {invite.showAmount && (
              <p className="mt-4 px-1 text-[13px] text-muted-foreground">
                {invite.from} har fått {formatKr(invite.received)} tillbaka med Tågstrul.
              </p>
            )}
          </div>
          <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-background from-70% to-transparent app-padding pt-6 pb-6">
            <button className={primaryButton} onClick={() => setStep("email")}>
              {amount ? `Kräv mina ${formatKr(amount)}` : "Kom igång"}
            </button>
            <p className="mt-2 text-center text-[13px] text-muted-foreground">Gratis. Tar en minut.</p>
          </div>
        </>
      )}

      {step === "email" && (
        <Panel title="Din e-post" text="Vi skickar en kod. Inget lösenord att komma ihåg.">
          <Input type="email" inputMode="email" autoFocus placeholder="namn@exempel.se" value={email} onChange={(e) => setEmail(e.target.value)} className="input-mobile" />
          <button className={cn(primaryButton, "mt-5")} disabled={!email.includes("@")} onClick={() => setStep("code")}>
            Skicka kod
          </button>
        </Panel>
      )}

      {step === "code" && (
        <Panel title="Skriv koden" text={`Vi skickade sex siffror till ${email || "din e-post"}.`}>
          <InputOTP maxLength={6} value={otp} onChange={setOtp} autoFocus>
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <button className={cn(primaryButton, "mt-5")} onClick={() => setStep("card")}>
            {otp.length === 6 ? "Fortsätt" : "Hoppa över i prototypen"}
          </button>
        </Panel>
      )}

      {step === "card" && (
        <Panel title="Ditt Movingo-kort" text="Ersättningen går på kortet du åkte med. Swish-numret är dit pengarna skickas.">
          {card ? (
            <div className="flex items-center gap-3 rounded-2xl bg-card p-4">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Check className="size-4" strokeWidth={3} />
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-semibold">Movingo-kortet är sparat</span>
                <span className="block font-mono text-[13px] tracking-wider text-muted-foreground">{card}</span>
              </span>
              <button onClick={() => setCard(null)} className="text-[13px] font-semibold text-primary">Ändra</button>
            </div>
          ) : (
            <div className="-mt-5">
              <AddCard first={false} onAdd={(c) => setCard(c.movingoId)} />
            </div>
          )}
          <label className="mt-5 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Swish-nummer</span>
            <Input type="tel" inputMode="tel" placeholder="070-123 45 67" value={swish} onChange={(e) => setSwish(e.target.value)} className="input-mobile" />
          </label>
          <button className={cn(primaryButton, "mt-6")} disabled={!card || swish.replace(/\D/g, "").length < 10} onClick={() => setStep("done")}>
            {amount ? `Kräv ${formatKr(amount)}` : "Klar"}
          </button>
        </Panel>
      )}

      {step === "done" && (
        <div className="app-padding flex flex-1 flex-col pt-10 pb-6">
          <span className="animate-scale-in flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Check className="size-8" strokeWidth={2.75} />
          </span>
          <h1 className="mt-5 text-[34px] leading-[1.1] font-extrabold tracking-tight">
            {train ? `${formatKr(train.estimatedCompensation)} är på gång.` : "Du är med."}
          </h1>
          <p className="mt-2 text-[17px] text-muted-foreground">
            {train
              ? `Vi skickar kravet så fort ${train.train} är framme i ${train.toStation} och Trafikverket har bekräftat förseningen.`
              : "Lägg till tåget du brukar ta så letar vi upp förseningar."}
          </p>

          {train && (
            <div className="mt-6 overflow-hidden rounded-2xl bg-card">
              <p className="px-4 pt-4 text-[13px] font-semibold text-muted-foreground">Från och med nu bevakar vi</p>
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">→</span>
                <span className="flex-1">
                  <span className="block text-base font-bold tabular-nums">{train.scheduledDeparture} <span className="text-[13px] font-medium text-muted-foreground">±30 min</span></span>
                  <span className="block text-[13px] text-muted-foreground">{train.fromStation} mot {train.toStation}, tåg {windowLabel(train.scheduledDeparture, 30)}</span>
                </span>
              </div>
              <label className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
                <span className="flex items-center gap-3">
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">←</span>
                  <span>
                    <span className="block text-[15px] font-semibold">Hemresan också</span>
                    <span className="block text-[13px] text-muted-foreground">Runt 17:00 mot {train.fromStation}, ändra senare</span>
                  </span>
                </span>
                <Switch checked={watchHome} onCheckedChange={setWatchHome} />
              </label>
            </div>
          )}
          <p className="mt-4 px-1 text-[13px] text-muted-foreground">{invite.from} får veta att du gick med.</p>

          <button className={cn(primaryButton, "mt-auto")}>Öppna Tågstrul</button>
        </div>
      )}
    </div>
  )
}

function Panel({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="app-padding animate-fade-up flex flex-col pt-4 pb-8">
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{title}</h1>
      <p className="mt-1 mb-5 text-[15px] text-muted-foreground">{text}</p>
      {children}
    </div>
  )
}

function How({ icon: Icon, title, text }: { icon: typeof Eye; title: string; text: string }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon className="size-4" />
      </span>
      <span>
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[13px] text-muted-foreground">{text}</span>
      </span>
    </li>
  )
}
