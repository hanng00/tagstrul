import { useState } from "react"
import { Check, Copy, Link2, Share } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { formatKr } from "@/pages/home/format"
import { useNav } from "./nav"
import { inviteLink, inviteMessage, liveTrains, useInvite } from "./invite"
import { BackHeader, primaryButton, SectionTitle, secondaryButton, StickyAction } from "./parts"

/**
 * Inviting someone the moment they feel the pain: a colleague writes "late train" in the
 * work chat. The link is about their train, today: pick it, and the message and the
 * preview say what it's worth to them. Nothing to explain about the app itself.
 */
export function ProtoInvite() {
  const { back, go } = useNav()
  const [invite, setInvite] = useInvite("inviter")
  const [sent, setSent] = useState<null | "shared" | "copied">(null)
  const train = liveTrains.find((t) => t.delayId === invite.trainId)

  if (sent) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="app-padding flex flex-col pt-14 pb-6">
          <span className="animate-scale-in flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Check className="size-8" strokeWidth={2.75} />
          </span>
          <h1 className="mt-5 text-[34px] leading-[1.1] font-extrabold tracking-tight">
            {sent === "copied" ? "Länken är kopierad." : "Skickat."}
          </h1>
          <p className="mt-2 text-[17px] text-muted-foreground">
            {train
              ? `När de kräver ${train.scheduledDeparture}-tåget säger vi till dig. Länken visar deras tåg resten av dagen.`
              : "Vi säger till när någon går med via din länk."}
          </p>
          <div className="mt-8">
            <SectionTitle>Dina inbjudningar</SectionTitle>
            <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
              <InviteRow title={train ? `${train.product} ${train.train}, idag` : "Din länk, idag"} status="Inte öppnad än" />
              <InviteRow title="Erik, 12 nov" status="Gick med, har fått 170 kr" done />
            </div>
          </div>
        </div>
        <StickyAction>
          <button className={primaryButton} onClick={() => go("/app")}>
            Klart
          </button>
        </StickyAction>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col">
      <BackHeader title="Bjud in" onBack={back} />
      <div className="app-padding pb-6">
        <h2 className="text-[26px] leading-tight font-extrabold tracking-tight">Vilket tåg sitter de på?</h2>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Länken visar deras tåg och vad det ger. Sena just nu på din sträcka:
        </p>

        <div className="mt-4 divide-y divide-border overflow-hidden rounded-2xl bg-card" role="radiogroup">
          {liveTrains.map((t) => (
            <Choice
              key={t.delayId}
              selected={invite.trainId === t.delayId}
              onClick={() => setInvite({ ...invite, trainId: t.delayId })}
              title={`${t.scheduledDeparture} ${t.fromStation} → ${t.toStation.replace(" C", "")}`}
              sub={`${t.product} ${t.train}, ${t.reason}`}
              badge={`+${t.delayMinutes} min`}
            />
          ))}
          <Choice
            selected={invite.trainId === null}
            onClick={() => setInvite({ ...invite, trainId: null })}
            title="Inget särskilt tåg"
            sub="En länk till Tågstrul med din sträcka"
          />
        </div>

        <div className="mt-8">
          <SectionTitle>Så här ser det ut</SectionTitle>
        </div>
        <ChatPreview message={inviteMessage(invite)} link={inviteLink(invite)} train={train} amount={invite.showAmount ? invite.received : null} />

        <label className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-card px-4 py-3">
          <span>
            <span className="block text-[15px] font-semibold">Visa vad jag fått tillbaka</span>
            <span className="block text-[13px] text-muted-foreground">{formatKr(invite.received)} hittills i år</span>
          </span>
          <Switch checked={invite.showAmount} onCheckedChange={(showAmount) => setInvite({ ...invite, showAmount })} />
        </label>
      </div>

      <StickyAction>
        <button className={primaryButton} onClick={() => setSent("shared")}>
          <Share className="size-5" /> Dela länken
        </button>
        <button className={cn(secondaryButton, "mt-2 h-12 text-[15px]")} onClick={() => setSent("copied")}>
          <Copy className="size-4" /> Kopiera {inviteLink(invite)}
        </button>
      </StickyAction>
    </div>
  )
}

function Choice({ selected, onClick, title, sub, badge }: { selected: boolean; onClick: () => void; title: string; sub: string; badge?: string }) {
  return (
    <button role="radio" aria-checked={selected} onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50">
      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2", selected ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
        {selected && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold tabular-nums">{title}</span>
        <span className="block truncate text-[13px] text-muted-foreground">{sub}</span>
      </span>
      {badge && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[13px] font-bold text-destructive">{badge}</span>}
    </button>
  )
}

/** The message as it lands in a chat: text bubble plus the link's preview card. */
function ChatPreview({
  message,
  link,
  train,
  amount,
}: {
  message: string
  link: string
  train?: (typeof liveTrains)[number]
  amount: number | null
}) {
  return (
    <div className="rounded-2xl bg-muted p-3">
      <div className="ml-auto max-w-[88%] overflow-hidden rounded-2xl rounded-br-md bg-card shadow-sm">
        <div className="bg-primary p-4 text-primary-foreground">
          <p className="text-[13px] font-semibold opacity-80">tagstrul.se</p>
          <p className="mt-1 text-lg leading-tight font-extrabold">
            {train
              ? `${train.scheduledDeparture}-tåget är ${train.delayMinutes} min sent. Du kan få ${train.estimatedCompensation} kr tillbaka.`
              : "Få tillbaka pengar när tåget är sent."}
          </p>
          {amount !== null && <p className="mt-2 text-[13px] opacity-80">Hannes har fått {formatKr(amount)} tillbaka med Tågstrul</p>}
        </div>
        <div className="p-3 text-[15px] leading-snug">
          {message} <span className="inline-flex items-center gap-1 font-semibold text-primary"><Link2 className="size-3.5" />{link}</span>
        </div>
      </div>
    </div>
  )
}

function InviteRow({ title, status, done }: { title: string; status: string; done?: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className={cn("flex size-7 items-center justify-center rounded-full", done ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>
        {done ? <Check className="size-4" strokeWidth={3} /> : <Link2 className="size-3.5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[13px] text-muted-foreground">{status}</span>
      </span>
    </div>
  )
}
